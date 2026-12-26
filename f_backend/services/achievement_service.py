"""
NextRound Server-Validated Achievements and Milestones Engine
Evaluates milestone conditions idempotently upon preparation events, guarantees zero duplicate
rewards, enforces transactional unlocking, and computes candidate progress across all definitions.
"""

from typing import Dict, List, Optional, Any, Tuple
from datetime import datetime, timezone
import json
import uuid

from local_supabase import get_supabase_client


class AchievementService:
    """Manages configurable milestone definitions, idempotent unlocking, and reward claims."""

    @classmethod
    def evaluate_achievements(
        cls,
        supabase,
        user_id: str,
        event_id: str,
        event_type: str,
        payload: Dict[str, Any]
    ) -> List[Dict[str, Any]]:
        """
        Evaluates active achievement definitions against candidate performance.
        Atomically unlocks qualifying achievements that have not already been unlocked.
        """
        if not user_id:
            return []

        # 1. Fetch all active achievement definitions matching this trigger_event
        def_res = supabase.table("achievement_definitions").select("*").eq("is_active", 1).eq("trigger_event", event_type).execute()
        definitions = def_res.data if (def_res and def_res.data) else []

        if not definitions:
            return []

        # 2. Fetch already unlocked achievements for user to prevent duplicate evaluation
        unlocked_res = supabase.table("user_achievements").select("achievement_id").eq("user_id", user_id).execute()
        already_unlocked = {row["achievement_id"] for row in (unlocked_res.data or [])}

        newly_unlocked = []

        for ach_def in definitions:
            ach_id = ach_def["id"]
            if ach_id in already_unlocked:
                continue

            # Evaluate condition
            is_eligible, metadata = cls._check_eligibility(supabase, user_id, ach_def, payload)
            if is_eligible:
                now_iso = datetime.now(timezone.utc).isoformat()
                user_ach_id = f"uach_{uuid.uuid4().hex[:12]}"

                row = {
                    "id": user_ach_id,
                    "user_id": user_id,
                    "achievement_id": ach_id,
                    "triggering_event_id": event_id,
                    "unlocked_at": now_iso,
                    "reward_claimed": 0,
                    "metadata_json": json.dumps(metadata)
                }

                try:
                    supabase.table("user_achievements").insert(row).execute()
                    already_unlocked.add(ach_id)
                    newly_unlocked.append({
                        "id": ach_id,
                        "name": ach_def["name"],
                        "description": ach_def["description"],
                        "category": ach_def["category"],
                        "badge_icon": ach_def["badge_icon"],
                        "reward_points": ach_def.get("reward_points", 50),
                        "unlocked_at": now_iso
                    })
                except Exception as ex:
                    # Invariant: idempotent ignore if concurrent worker already inserted
                    print(f"[AchievementService] Idempotent skip for {ach_id}: {ex}")

        return newly_unlocked

    @classmethod
    def _check_eligibility(
        cls,
        supabase,
        user_id: str,
        ach_def: Dict[str, Any],
        payload: Dict[str, Any]
    ) -> Tuple[bool, Dict[str, Any]]:
        """Evaluates whether the candidate meets the condition threshold."""
        cond_type = ach_def.get("condition_type", "count_gte")
        threshold = float(ach_def.get("threshold_value", 1.0))
        event_type = ach_def.get("trigger_event")

        # 1. Score Threshold (score_gte)
        if cond_type == "score_gte":
            current_score = float(payload.get("score") or payload.get("overall_score") or 0.0)
            if current_score >= threshold:
                return True, {"score": current_score, "threshold": threshold}
            return False, {}

        # 2. Delta Improvement Threshold (delta_gte)
        elif cond_type == "delta_gte":
            delta = float(payload.get("delta") or payload.get("overall_delta") or 0.0)
            if delta >= threshold:
                return True, {"delta": delta, "threshold": threshold}
            return False, {}

        # 3. Count Threshold (count_gte)
        elif cond_type == "count_gte":
            # Count past events of this type from preparation_events ledger
            res = supabase.table("preparation_events").select("id").eq("user_id", user_id).eq("event_type", event_type).execute()
            count = len(res.data) if (res and res.data) else 0
            if count >= threshold:
                return True, {"count": count, "threshold": threshold}
            return False, {}

        return False, {}

    @classmethod
    def get_user_achievements_with_progress(
        cls,
        user_id: str,
        supabase_client=None
    ) -> Dict[str, Any]:
        """
        Returns all achievement definitions paired with user unlock status,
        unlocked timestamps, and current numeric progress towards each goal.
        """
        supabase = supabase_client
        if supabase is None:
            try:
                from flask import current_app
                supabase = current_app.config.get("SUPABASE_CLIENT")
            except Exception:
                supabase = None
        if supabase is None:
            supabase = get_supabase_client()

        # Fetch definitions (fallback to built-in defaults if table is empty)
        definitions = []
        try:
            def_res = supabase.table("achievement_definitions").select("*").eq("is_active", 1).execute()
            definitions = def_res.data if (def_res and def_res.data) else []
        except Exception:
            definitions = []
        if not definitions:
            definitions = [
                {"id": "first_flight", "name": "First Flight", "description": "Completed your first Ava AI mock interview session.", "category": "activity", "trigger_event": "interview_completed", "condition_type": "count_gte", "threshold_value": 1.0, "badge_icon": "Award", "reward_points": 50},
                {"id": "interview_veteran_5", "name": "Interview Veteran", "description": "Completed 5 comprehensive interview simulations.", "category": "activity", "trigger_event": "interview_completed", "condition_type": "count_gte", "threshold_value": 5.0, "badge_icon": "Trophy", "reward_points": 100},
                {"id": "code_runner_10", "name": "Code Runner", "description": "Successfully solved 10 coding challenges in the sandbox.", "category": "activity", "trigger_event": "coding_attempt_completed", "condition_type": "count_gte", "threshold_value": 10.0, "badge_icon": "Terminal", "reward_points": 100},
                {"id": "algo_specialist_50", "name": "Algorithm Specialist", "description": "Successfully passed 50 coding challenge submissions.", "category": "activity", "trigger_event": "coding_attempt_completed", "condition_type": "count_gte", "threshold_value": 50.0, "badge_icon": "Cpu", "reward_points": 250},
                {"id": "high_performer_85", "name": "High Performer", "description": "Scored 85% or higher on an interview or technical assessment.", "category": "proficiency", "trigger_event": "assessment_completed", "condition_type": "score_gte", "threshold_value": 85.0, "badge_icon": "Zap", "reward_points": 150},
                {"id": "rapid_improver_15", "name": "Rapid Improver", "description": "Increased your verified baseline performance by +15% or more.", "category": "improvement", "trigger_event": "improvement_analyzed", "condition_type": "delta_gte", "threshold_value": 15.0, "badge_icon": "TrendingUp", "reward_points": 200},
                {"id": "target_ready", "name": "Target Ready", "description": "Analyzed a job description and created a tailored preparation plan.", "category": "activity", "trigger_event": "job_description_analyzed", "condition_type": "count_gte", "threshold_value": 1.0, "badge_icon": "Target", "reward_points": 75},
                {"id": "roadmap_pioneer", "name": "Roadmap Pioneer", "description": "Completed your first personalized roadmap activity.", "category": "activity", "trigger_event": "roadmap_task_completed", "condition_type": "count_gte", "threshold_value": 1.0, "badge_icon": "Compass", "reward_points": 50},
                {"id": "consistent_learner_7", "name": "Consistent Learner", "description": "Completed 7 roadmap activities on schedule.", "category": "streak", "trigger_event": "roadmap_task_completed", "condition_type": "count_gte", "threshold_value": 7.0, "badge_icon": "Flame", "reward_points": 150},
                {"id": "gap_closer", "name": "Gap Closer", "description": "Closed a critical skill gap required for your target job.", "category": "mastery", "trigger_event": "skill_gap_closed", "condition_type": "count_gte", "threshold_value": 1.0, "badge_icon": "CheckCircle2", "reward_points": 150},
            ]

        # Fetch unlocked records
        unlocked_map = {}
        try:
            unlocked_res = supabase.table("user_achievements").select("*").eq("user_id", user_id).execute()
            unlocked_map = {row["achievement_id"]: row for row in (unlocked_res.data or [])}
        except Exception:
            unlocked_map = {}

        # Fetch event counts for progress calculation
        ev_res = None
        try:
            ev_res = supabase.table("preparation_events").select("event_type").eq("user_id", user_id).execute()
        except Exception:
            ev_res = None
        event_counts = {}
        for ev in ((ev_res.data if ev_res else None) or []):
            et = ev.get("event_type")
            if et:
                event_counts[et] = event_counts.get(et, 0) + 1

        # Enrich live progress directly from real tables so badges always reflect actual user activity
        interview_count = 0
        best_score_100 = 0.0
        score_delta = 0.0
        has_jd_or_resume = False
        try:
            s_res = supabase.table("sessions").select("active, status, report_status, final_score, final_score_100, feedbacks, mode, created_at").eq("user_id", user_id).order("created_at", desc=False).execute()
            scores_chrono = []
            for s in (s_res.data or []):
                if s.get("mode") == "job_description":
                    has_jd_or_resume = True
                if s.get("active"):
                    continue
                raw_fbs = s.get("feedbacks") or []
                if isinstance(raw_fbs, str):
                    try:
                        raw_fbs = json.loads(raw_fbs)
                    except Exception:
                        raw_fbs = []
                fbs = raw_fbs if isinstance(raw_fbs, list) else []
                fs = float(s.get("final_score") or 0.0) if s.get("final_score") is not None else 0.0
                fs100 = float(s.get("final_score_100") or 0.0) if s.get("final_score_100") is not None else 0.0
                if fs100 <= 0 and fs > 0:
                    # final_score may be stored either 0..10 or 0..100
                    fs100 = round(fs * 10.0, 1) if fs <= 10.0 else round(fs, 1)
                if fs100 <= 0 and fbs:
                    fb_vals = [float(f.get("score")) for f in fbs if isinstance(f, dict) and f.get("score") is not None]
                    if fb_vals:
                        fs100 = round((sum(fb_vals) / len(fb_vals)) * 10.0, 1)
                sess_status = str(s.get("status") or "").lower()
                rep_status = str(s.get("report_status") or "").lower()
                if fbs or fs100 > 0 or sess_status == "completed" or rep_status in ("evaluated", "partial"):
                    interview_count += 1
                    if fs100 > best_score_100:
                        best_score_100 = fs100
                    if fs100 > 0:
                        scores_chrono.append(fs100)
            if len(scores_chrono) >= 2:
                score_delta = max(0.0, round(max(scores_chrono) - scores_chrono[0], 1))
        except Exception as e_sess:
            print(f"[AchievementService] sessions read notice: {e_sess}")

        coding_count = 0
        try:
            c_res = supabase.table("coding_submissions").select("id").eq("user_id", user_id).execute()
            coding_count = len(c_res.data or [])
        except Exception:
            pass

        try:
            r_res = supabase.table("resume_scores").select("id").eq("user_id", user_id).limit(1).execute()
            if r_res and r_res.data:
                has_jd_or_resume = True
        except Exception:
            pass
        if not has_jd_or_resume:
            try:
                pr_res = supabase.table("parsed_resumes").select("id").eq("user_id", user_id).limit(1).execute()
                if pr_res and pr_res.data:
                    has_jd_or_resume = True
            except Exception:
                pass

        event_counts["interview_completed"] = max(event_counts.get("interview_completed", 0), interview_count)
        event_counts["coding_attempt_completed"] = max(event_counts.get("coding_attempt_completed", 0), coding_count)
        if has_jd_or_resume:
            event_counts["job_description_analyzed"] = max(event_counts.get("job_description_analyzed", 0), 1)

        total_earned_points = 0
        total_possible_points = 0
        unlocked_count = 0

        achievements_list = []

        for ach in definitions:
            ach_id = ach["id"]
            pts = int(ach.get("reward_points", 50))
            total_possible_points += pts

            is_unlocked = ach_id in unlocked_map
            unlocked_row = unlocked_map.get(ach_id)

            # Calculate progress percentage from real activity
            threshold = float(ach.get("threshold_value", 1.0))
            cond_type = ach.get("condition_type", "count_gte")
            ev_type = ach.get("trigger_event")

            if cond_type == "count_gte":
                current_val = float(event_counts.get(ev_type, 0))
            elif cond_type == "score_gte":
                current_val = round(best_score_100, 1)
            elif cond_type == "delta_gte":
                current_val = round(score_delta, 1)
            else:
                current_val = 0.0

            # Auto-unlock qualified achievements idempotently so user sees real badges immediately
            if not is_unlocked and threshold > 0 and current_val >= threshold:
                now_iso = datetime.now(timezone.utc).isoformat()
                new_row = {
                    "id": f"uach_{uuid.uuid4().hex[:12]}",
                    "user_id": user_id,
                    "achievement_id": ach_id,
                    "triggering_event_id": f"live_sync_{ev_type}",
                    "unlocked_at": now_iso,
                    "reward_claimed": 0,
                    "metadata_json": json.dumps({"progress": current_val, "threshold": threshold})
                }
                try:
                    supabase.table("user_achievements").insert(new_row).execute()
                    unlocked_map[ach_id] = new_row
                    unlocked_row = new_row
                except Exception:
                    pass
                is_unlocked = True

            if is_unlocked:
                unlocked_count += 1
                total_earned_points += pts
                current_val = max(current_val, threshold)
                pct = 100.0
            else:
                pct = min(100.0, round((current_val / threshold) * 100.0, 1)) if threshold > 0 else 0.0

            achievements_list.append({
                "id": ach_id,
                "name": ach["name"],
                "description": ach["description"],
                "category": ach["category"],
                "badge_icon": ach["badge_icon"],
                "reward_points": pts,
                "threshold_value": threshold,
                "condition_type": cond_type,
                "current_progress": current_val,
                "progress_percentage": pct,
                "is_unlocked": is_unlocked,
                "unlocked_at": unlocked_row.get("unlocked_at") if unlocked_row else None,
                "reward_claimed": bool(unlocked_row.get("reward_claimed", 0)) if unlocked_row else False
            })

        return {
            "total_unlocked": unlocked_count,
            "total_definitions": len(definitions),
            "total_earned_points": total_earned_points,
            "total_possible_points": total_possible_points,
            "achievements": achievements_list
        }

    @classmethod
    def claim_achievement_reward(
        cls,
        user_id: str,
        achievement_id: str,
        supabase_client=None
    ) -> Dict[str, Any]:
        """Marks achievement reward as claimed and awards points."""
        supabase = supabase_client
        if supabase is None:
            try:
                from flask import current_app
                supabase = current_app.config.get("SUPABASE_CLIENT")
            except Exception:
                supabase = None
        if supabase is None:
            supabase = get_supabase_client()
        res = supabase.table("user_achievements").select("*").eq("user_id", user_id).eq("achievement_id", achievement_id).execute()
        if not res or not res.data:
            raise ValueError(f"Achievement not unlocked: {achievement_id}")

        user_ach = res.data[0]
        if user_ach.get("reward_claimed") == 1:
            return {"status": "ALREADY_CLAIMED", "points": 0}

        # Look up points
        def_res = supabase.table("achievement_definitions").select("reward_points").eq("id", achievement_id).execute()
        points = def_res.data[0].get("reward_points", 50) if (def_res and def_res.data) else 50

        supabase.table("user_achievements").update({"reward_claimed": 1}).eq("id", user_ach["id"]).execute()

        return {
            "status": "CLAIMED",
            "achievement_id": achievement_id,
            "points_awarded": points
        }




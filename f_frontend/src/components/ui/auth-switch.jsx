import React from "react";

export default function AuthSwitch({
  isSignUp,
  onToggleMode,
  formData,
  onChange,
  onSignIn,
  onSignUp,
  onGoogleLogin,
  onForgotPassword,
  onAdminLogin,
  onSuperAdminLogin,
  loading = false,
  googleLoading = false,
  message = null,
}) {
  return (
    <div className="auth-switch">
      <style>{`
        .auth-switch,
        .auth-switch * {
          box-sizing: border-box;
        }

        .auth-switch {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          min-height: 100vh;
          width: 100%;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          padding: 20px;
          gap: 14px;
        }

        .auth-switch .as-container {
          position: relative;
          width: 100%;
          max-width: 900px;
          height: 560px;
          background: white;
          border-radius: 20px;
          box-shadow: 0 25px 50px rgba(0, 0, 0, 0.22);
          overflow: hidden;
        }

        .auth-switch .forms-container {
          position: absolute;
          width: 100%;
          height: 100%;
          top: 0;
          left: 0;
        }

        .auth-switch .signin-signup {
          position: absolute;
          top: 50%;
          transform: translate(-50%, -50%);
          left: 75%;
          width: 50%;
          transition: 1s 0.7s ease-in-out;
          display: grid;
          grid-template-columns: 1fr;
          z-index: 5;
        }

        .auth-switch form {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          padding: 0 3.2rem;
          transition: all 0.2s 0.7s;
          overflow: hidden;
          grid-column: 1 / 2;
          grid-row: 1 / 2;
        }

        .auth-switch form.sign-up-form {
          opacity: 0;
          z-index: 1;
        }

        .auth-switch form.sign-in-form {
          z-index: 2;
        }

        .auth-switch .title {
          font-size: 2rem;
          color: #1e293b;
          margin-bottom: 8px;
          font-weight: 800;
        }

        .auth-switch .input-field {
          max-width: 380px;
          width: 100%;
          background-color: #f1f5f9;
          margin: 8px 0;
          height: 50px;
          border-radius: 50px;
          display: grid;
          grid-template-columns: 15% 85%;
          padding: 0 0.4rem;
          position: relative;
          transition: 0.3s;
        }

        .auth-switch .input-field:focus-within {
          background-color: #e2e8f0;
          box-shadow: 0 0 0 2px #667eea;
        }

        .auth-switch .input-field i {
          text-align: center;
          line-height: 50px;
          color: #64748b;
          font-style: normal;
          font-size: 1rem;
        }

        .auth-switch .input-field input {
          background: none;
          outline: none;
          border: none;
          line-height: 1;
          font-weight: 500;
          font-size: 0.95rem;
          color: #0f172a;
          width: 100%;
        }

        .auth-switch .input-field input::placeholder {
          color: #94a3b8;
          font-weight: 400;
        }

        .auth-switch .as-btn {
          width: 170px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border: none;
          outline: none;
          height: 46px;
          border-radius: 46px;
          color: #fff;
          text-transform: uppercase;
          font-weight: 700;
          margin: 10px 0;
          cursor: pointer;
          transition: 0.3s;
          font-size: 0.85rem;
          letter-spacing: 0.5px;
        }

        .auth-switch .as-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(102, 126, 234, 0.4);
        }

        .auth-switch .as-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .auth-switch .panels-container {
          position: absolute;
          height: 100%;
          width: 100%;
          top: 0;
          left: 0;
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          pointer-events: none;
        }

        .auth-switch .panel {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          z-index: 6;
        }

        .auth-switch .left-panel {
          pointer-events: all;
          padding: 3rem 17% 2rem 12%;
        }

        .auth-switch .right-panel {
          pointer-events: none;
          padding: 3rem 12% 2rem 17%;
        }

        .auth-switch .panel .content {
          color: #fff;
          transition: transform 0.9s ease-in-out;
          transition-delay: 0.6s;
        }

        .auth-switch .panel h3 {
          font-weight: 700;
          line-height: 1.2;
          font-size: 1.5rem;
          margin-bottom: 10px;
          color: #fff;
        }

        .auth-switch .panel p {
          font-size: 0.92rem;
          padding: 0.5rem 0 1rem;
          color: rgba(255, 255, 255, 0.92);
        }

        .auth-switch .as-btn.transparent {
          margin: 0;
          background: none;
          border: 2px solid #fff;
          width: 130px;
          height: 41px;
          font-weight: 700;
          font-size: 0.8rem;
        }

        .auth-switch .as-btn.transparent:hover {
          background: rgba(255, 255, 255, 0.14);
        }

        .auth-switch .right-panel .content {
          transform: translateX(800px);
        }

        .auth-switch .as-container.sign-up-mode:before {
          transform: translate(100%, -50%);
          right: 52%;
        }

        .auth-switch .as-container.sign-up-mode .left-panel .content {
          transform: translateX(-800px);
        }

        .auth-switch .as-container.sign-up-mode .signin-signup {
          left: 25%;
        }

        .auth-switch .as-container.sign-up-mode form.sign-up-form {
          opacity: 1;
          z-index: 2;
        }

        .auth-switch .as-container.sign-up-mode form.sign-in-form {
          opacity: 0;
          z-index: 1;
        }

        .auth-switch .as-container.sign-up-mode .right-panel .content {
          transform: translateX(0%);
        }

        .auth-switch .as-container.sign-up-mode .left-panel {
          pointer-events: none;
        }

        .auth-switch .as-container.sign-up-mode .right-panel {
          pointer-events: all;
        }

        .auth-switch .as-container:before {
          content: "";
          position: absolute;
          height: 2000px;
          width: 2000px;
          top: -10%;
          right: 48%;
          transform: translateY(-50%);
          background: linear-gradient(-45deg, #667eea 0%, #764ba2 100%);
          transition: 1.8s ease-in-out;
          border-radius: 50%;
          z-index: 6;
        }

        .auth-switch .google-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 10px 22px;
          border-radius: 50px;
          border: 1px solid #cbd5e1;
          background: #ffffff;
          color: #1e293b;
          font-size: 0.88rem;
          font-weight: 700;
          cursor: pointer;
          transition: 0.2s;
          margin-top: 6px;
        }

        .auth-switch .google-btn:hover {
          border-color: #667eea;
          box-shadow: 0 5px 15px rgba(102, 126, 234, 0.18);
          transform: translateY(-1px);
        }

        @media (max-width: 870px) {
          .auth-switch .as-container {
            min-height: 760px;
            height: auto;
          }
          .auth-switch .signin-signup {
            width: 100%;
            top: 95%;
            transform: translate(-50%, -100%);
            transition: 1s 0.8s ease-in-out;
          }
          .auth-switch .signin-signup,
          .auth-switch .as-container.sign-up-mode .signin-signup {
            left: 50%;
          }
          .auth-switch .panels-container {
            grid-template-columns: 1fr;
            grid-template-rows: 1fr 2fr 1fr;
          }
          .auth-switch .panel {
            flex-direction: row;
            justify-content: space-around;
            align-items: center;
            padding: 2rem 8%;
            grid-column: 1 / 2;
          }
          .auth-switch .right-panel {
            grid-row: 3 / 4;
          }
          .auth-switch .left-panel {
            grid-row: 1 / 2;
          }
          .auth-switch .panel .content {
            padding-right: 10%;
          }
          .auth-switch .as-container:before {
            width: 1500px;
            height: 1500px;
            transform: translateX(-50%);
            left: 30%;
            bottom: 68%;
            right: initial;
            top: initial;
            transition: 2s ease-in-out;
          }
          .auth-switch .as-container.sign-up-mode:before {
            transform: translate(-50%, 100%);
            bottom: 32%;
            right: initial;
          }
          .auth-switch .as-container.sign-up-mode .left-panel .content {
            transform: translateY(-300px);
          }
          .auth-switch .as-container.sign-up-mode .right-panel .content {
            transform: translateY(0px);
          }
          .auth-switch .right-panel .content {
            transform: translateY(300px);
          }
          .auth-switch .as-container.sign-up-mode .signin-signup {
            top: 5%;
            transform: translate(-50%, 0);
          }
        }

        @media (max-width: 570px) {
          .auth-switch form {
            padding: 0 1.4rem;
          }
        }
      `}</style>

      {/* Top Brand Header */}
      <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#ffffff" }}>
        <img src="/nextround-icon.svg" alt="NextRound" style={{ width: "34px", height: "34px", borderRadius: "8px", background: "#fff", padding: "3px" }} />
        <span style={{ fontSize: "22px", fontWeight: 900, letterSpacing: "-0.4px" }}>NextRound</span>
      </div>

      <div className={isSignUp ? "as-container sign-up-mode" : "as-container"}>
        <div className="forms-container">
          <div className="signin-signup">
            {/* SIGN IN FORM */}
            <form className="sign-in-form" onSubmit={onSignIn}>
              <h2 className="title">Sign in</h2>
              {message?.text && !isSignUp && (
                <div style={{
                  width: "100%",
                  maxWidth: "380px",
                  padding: "8px 12px",
                  borderRadius: "10px",
                  fontSize: "12px",
                  fontWeight: 600,
                  marginBottom: "6px",
                  background: message.type === "success" ? "#ecfdf5" : "#fef2f2",
                  color: message.type === "success" ? "#059669" : "#dc2626",
                  border: message.type === "success" ? "1px solid #a7f3d0" : "1px solid #fecaca",
                }}>
                  {message.text}
                </div>
              )}
              <div className="input-field">
                <i>📧</i>
                <input
                  type="email"
                  name="email"
                  placeholder="Email"
                  value={formData.email}
                  onChange={onChange}
                  required
                />
              </div>
              <div className="input-field">
                <i>🔒</i>
                <input
                  type="password"
                  name="password"
                  placeholder="Password"
                  value={formData.password}
                  onChange={onChange}
                  required
                />
              </div>
              {onForgotPassword && (
                <button
                  type="button"
                  onClick={onForgotPassword}
                  style={{ background: "none", border: "none", color: "#667eea", fontSize: "12px", fontWeight: 700, cursor: "pointer", alignSelf: "flex-end", marginRight: "8px" }}
                >
                  Forgot password?
                </button>
              )}
              <button type="submit" disabled={loading} className="as-btn">
                {loading ? "Signing in..." : "Login"}
              </button>

              <p style={{ fontSize: "12.5px", color: "#64748b", margin: "8px 0 4px" }}>Or continue with Google</p>
              <button type="button" onClick={onGoogleLogin} disabled={googleLoading} className="google-btn">
                <GoogleIcon />
                <span>{googleLoading ? "Connecting Google..." : "Sign in with Google"}</span>
              </button>
            </form>

            {/* SIGN UP FORM */}
            <form className="sign-up-form" onSubmit={onSignUp}>
              <h2 className="title">Sign up</h2>
              {message?.text && isSignUp && (
                <div style={{
                  width: "100%",
                  maxWidth: "380px",
                  padding: "8px 12px",
                  borderRadius: "10px",
                  fontSize: "12px",
                  fontWeight: 600,
                  marginBottom: "6px",
                  background: message.type === "success" ? "#ecfdf5" : "#fef2f2",
                  color: message.type === "success" ? "#059669" : "#dc2626",
                  border: message.type === "success" ? "1px solid #a7f3d0" : "1px solid #fecaca",
                }}>
                  {message.text}
                </div>
              )}
              <div className="input-field">
                <i>👤</i>
                <input
                  type="text"
                  name="name"
                  placeholder="Full Name"
                  value={formData.name}
                  onChange={onChange}
                  required
                />
              </div>
              <div className="input-field">
                <i>📧</i>
                <input
                  type="email"
                  name="email"
                  placeholder="Email"
                  value={formData.email}
                  onChange={onChange}
                  required
                />
              </div>
              <div className="input-field">
                <i>🔒</i>
                <input
                  type="password"
                  name="password"
                  placeholder="Password"
                  value={formData.password}
                  onChange={onChange}
                  required
                />
              </div>
              <button type="submit" disabled={loading} className="as-btn">
                {loading ? "Creating..." : "Sign up"}
              </button>

              <p style={{ fontSize: "12.5px", color: "#64748b", margin: "8px 0 4px" }}>Or continue with Google</p>
              <button type="button" onClick={onGoogleLogin} disabled={googleLoading} className="google-btn">
                <GoogleIcon />
                <span>{googleLoading ? "Connecting Google..." : "Sign up with Google"}</span>
              </button>
            </form>
          </div>
        </div>

        <div className="panels-container">
          <div className="panel left-panel">
            <div className="content">
              <h3>New here?</h3>
              <p>
                Join NextRound today and practice AI-powered mock interviews tailored to your role!
              </p>
              <button
                type="button"
                className="as-btn transparent"
                onClick={() => onToggleMode(true)}
              >
                Sign up
              </button>
            </div>
          </div>

          <div className="panel right-panel">
            <div className="content">
              <h3>One of us?</h3>
              <p>Welcome back! Sign in to continue your interview preparation.</p>
              <button
                type="button"
                className="as-btn transparent"
                onClick={() => onToggleMode(false)}
              >
                Sign in
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Portal Links */}
      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", justifyContent: "center" }}>
        {onAdminLogin && (
          <button
            type="button"
            onClick={onAdminLogin}
            style={{ background: "rgba(255,255,255,0.16)", border: "1px solid rgba(255,255,255,0.35)", color: "#fff", borderRadius: "999px", padding: "7px 16px", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}
          >
            Admin Login
          </button>
        )}
        {onSuperAdminLogin && (
          <button
            type="button"
            onClick={onSuperAdminLogin}
            style={{ background: "rgba(255,255,255,0.16)", border: "1px solid rgba(255,255,255,0.35)", color: "#fff", borderRadius: "999px", padding: "7px 16px", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}
          >
            Super Admin
          </button>
        )}
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

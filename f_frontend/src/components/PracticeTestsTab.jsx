import React, { useState, useEffect, useMemo } from "react";
import { BACKEND_URL } from "../config/apiConfig";

const QUESTION_BANK = {
  C: {
    group: "Technical",
    title: "C Programming",
    subtitle: "Pointers, memory, arrays, structs & basics",
    color: "#2563eb",
    bg: "#eff6ff",
    questions: [
      { q: "Which operator is used to get the memory address of a variable in C?", opts: ["*", "&", "->", "."], ans: 1, exp: "The address-of operator '&' returns the memory address of a variable." },
      { q: "What is the size of 'int' typically on a 32-bit/64-bit GCC system?", opts: ["1 byte", "2 bytes", "4 bytes", "8 bytes"], ans: 2, exp: "On standard 32-bit and 64-bit GCC platforms, int is 4 bytes." },
      { q: "Which function dynamically allocates memory and initializes all bits to zero?", opts: ["malloc()", "calloc()", "realloc()", "free()"], ans: 1, exp: "calloc() allocates contiguous memory and zero-initializes every byte." },
      { q: "What is the index of the last element in an array of size N?", opts: ["N", "N - 1", "N + 1", "0"], ans: 1, exp: "C arrays are 0-indexed, so valid indices range from 0 to N - 1." },
      { q: "Which keyword prevents a variable's value from being modified?", opts: ["static", "volatile", "const", "register"], ans: 2, exp: "The const qualifier marks a variable as read-only after initialization." },
      { q: "What does the 'break' statement do inside a loop?", opts: ["Skips current iteration", "Exits the loop immediately", "Restarts the loop", "Pauses execution"], ans: 1, exp: "break terminates the innermost enclosing loop or switch statement." },
      { q: "Which header file is required for printf() and scanf()?", opts: ["stdlib.h", "string.h", "stdio.h", "conio.h"], ans: 2, exp: "stdio.h declares standard input/output functions like printf and scanf." },
      { q: "What is a dangling pointer in C?", opts: ["Pointer set to NULL", "Pointer pointing to freed memory", "Pointer to a constant", "Uninitialized integer"], ans: 1, exp: "A dangling pointer still holds the address of memory that has been freed or gone out of scope." },
      { q: "Which storage class preserves a local variable's value between function calls?", opts: ["auto", "extern", "static", "register"], ans: 2, exp: "A static local variable retains its value across multiple calls to the function." },
      { q: "What is the return value of main() indicating successful execution?", opts: ["1", "-1", "0", "NULL"], ans: 2, exp: "Returning 0 from main() signals normal, error-free termination to the OS." },
    ],
  },
  "C++": {
    group: "Technical",
    title: "C++",
    subtitle: "OOP, STL, references, polymorphism & memory",
    color: "#7c3aed",
    bg: "#f5f3ff",
    questions: [
      { q: "Which OOP concept allows a function name to have multiple forms in C++?", opts: ["Encapsulation", "Polymorphism", "Abstraction", "Inheritance"], ans: 1, exp: "Polymorphism lets functions/operators behave differently via overloading or overriding." },
      { q: "Which keyword is used to achieve runtime polymorphism in C++?", opts: ["static", "friend", "virtual", "inline"], ans: 2, exp: "Declaring a base-class function virtual enables dynamic dispatch at runtime." },
      { q: "What is the default access specifier for members of a C++ class?", opts: ["public", "protected", "private", "friend"], ans: 2, exp: "Class members are private by default (unlike struct members, which are public)." },
      { q: "Which STL container stores unique sorted keys automatically?", opts: ["vector", "list", "set", "queue"], ans: 2, exp: "std::set maintains unique elements in sorted order using a balanced BST." },
      { q: "Which operator is used to release memory allocated with 'new'?", opts: ["free", "delete", "remove", "clear"], ans: 1, exp: "Memory allocated with new must be released with delete (or delete[] for arrays)." },
      { q: "Can a reference in C++ be reassigned to refer to another variable after initialization?", opts: ["Yes, anytime", "No, never", "Only inside loops", "Only for pointers"], ans: 1, exp: "References are aliases bound at initialization and cannot be rebound." },
      { q: "What is a destructor's name in a class named 'Student'?", opts: ["Student()", "~Student()", "deleteStudent()", "freeStudent()"], ans: 1, exp: "A destructor uses a tilde (~) prefix followed by the class name." },
      { q: "Which of the following cannot be overloaded in C++?", opts: ["+", "==", "::", "[]"], ans: 2, exp: "The scope resolution operator (::) cannot be overloaded in C++." },
      { q: "What is the time complexity of accessing an element by index in std::vector?", opts: ["O(1)", "O(log n)", "O(n)", "O(n log n)"], ans: 0, exp: "std::vector uses contiguous memory, allowing O(1) random access." },
      { q: "What is a constructor with no parameters called?", opts: ["Copy constructor", "Default constructor", "Virtual constructor", "Static constructor"], ans: 1, exp: "A default constructor takes no arguments (or all arguments have defaults)." },
    ],
  },
  Java: {
    group: "Technical",
    title: "Java",
    subtitle: "JVM, OOP, collections, exceptions & threads",
    color: "#ea580c",
    bg: "#fff7ed",
    questions: [
      { q: "Which component executes Java bytecode?", opts: ["JDK", "JVM", "JAVAC", "JRE only"], ans: 1, exp: "The Java Virtual Machine (JVM) interprets/JIT-compiles and runs bytecode." },
      { q: "Which keyword is used to inherit a class in Java?", opts: ["implements", "inherits", "extends", "super"], ans: 2, exp: "Classes inherit another class using extends; interfaces use implements." },
      { q: "Which collection does NOT allow duplicate elements?", opts: ["ArrayList", "LinkedList", "HashSet", "Vector"], ans: 2, exp: "HashSet implements Set and rejects duplicate values." },
      { q: "Are Strings mutable or immutable in Java?", opts: ["Mutable", "Immutable", "Mutable only in main()", "Depends on OS"], ans: 1, exp: "Java String objects are immutable; use StringBuilder for mutable text." },
      { q: "Which block always executes whether an exception occurs or not?", opts: ["try", "catch", "finally", "throw"], ans: 2, exp: "The finally block runs for cleanup regardless of whether an exception is thrown." },
      { q: "Which access modifier makes a member visible only within the same class?", opts: ["public", "protected", "default", "private"], ans: 3, exp: "private restricts visibility strictly to the declaring class." },
      { q: "What is the parent class of every class in Java?", opts: ["Main", "System", "Object", "Class"], ans: 2, exp: "java.lang.Object is the root superclass of the Java class hierarchy." },
      { q: "Which keyword prevents a method from being overridden in subclasses?", opts: ["static", "final", "abstract", "volatile"], ans: 1, exp: "Marking a method final stops subclasses from overriding it." },
      { q: "Does Java support multiple inheritance of classes directly?", opts: ["Yes", "No", "Only with abstract classes", "Only in Java 8+"], ans: 1, exp: "Java avoids the diamond problem by disallowing multiple class inheritance; interfaces are used instead." },
      { q: "Which method is the entry point of a standalone Java application?", opts: ["start()", "init()", "main()", "run()"], ans: 2, exp: "Execution begins at public static void main(String[] args)." },
    ],
  },
  Python: {
    group: "Technical",
    title: "Python",
    subtitle: "Data types, lists, dicts, functions & OOP",
    color: "#059669",
    bg: "#ecfdf5",
    questions: [
      { q: "Which Python data type is immutable?", opts: ["list", "dict", "set", "tuple"], ans: 3, exp: "Tuples cannot be modified after creation, unlike lists, dicts, and sets." },
      { q: "Which keyword is used to define a function in Python?", opts: ["func", "function", "def", "lambda"], ans: 2, exp: "def defines named functions; lambda creates anonymous one-line functions." },
      { q: "What does len([10, 20, 30, 40]) return?", opts: ["3", "4", "5", "40"], ans: 1, exp: "len() returns the total number of elements in the sequence (4)." },
      { q: "How do you insert a single comment line in Python?", opts: ["// comment", "# comment", "/* comment */", "-- comment"], ans: 1, exp: "Python uses the # symbol for single-line comments." },
      { q: "Which method adds an element to the end of a list?", opts: ["add()", "push()", "append()", "insertEnd()"], ans: 2, exp: "list.append(x) adds x as the last element in place." },
      { q: "What is the output type of 5 / 2 in Python 3?", opts: ["int", "float", "str", "bool"], ans: 1, exp: "True division (/) always returns a float (2.5) in Python 3." },
      { q: "Which keyword handles exceptions in Python?", opts: ["try / catch", "try / except", "do / catch", "error / handle"], ans: 1, exp: "Python uses try and except blocks for exception handling." },
      { q: "What does a dictionary store in Python?", opts: ["Ordered indices only", "Key-value pairs", "Only unique numbers", "Functions only"], ans: 1, exp: "Dictionaries map unique hashable keys to values." },
      { q: "What is 'self' in a Python class method?", opts: ["Global keyword", "Reference to current instance", "Parent class name", "Module importer"], ans: 1, exp: "self refers to the object instance on which the method is called." },
      { q: "Which statement is used to check membership inside a list?", opts: ["has", "contains", "in", "exists"], ans: 2, exp: "Example: 'a' in ['a', 'b'] evaluates to True." },
    ],
  },
  DBMS: {
    group: "Technical",
    title: "DBMS & SQL",
    subtitle: "Keys, normalization, joins, ACID & queries",
    color: "#0891b2",
    bg: "#ecfeff",
    questions: [
      { q: "Which key uniquely identifies each row in a table and cannot be NULL?", opts: ["Foreign Key", "Primary Key", "Super Key", "Alternate Key"], ans: 1, exp: "A Primary Key enforces both uniqueness and NOT NULL." },
      { q: "Which SQL command removes all rows from a table AND deletes its structure?", opts: ["DELETE", "TRUNCATE", "DROP", "REMOVE"], ans: 2, exp: "DROP TABLE deletes both the data and the table schema." },
      { q: "What does the 'A' in ACID properties stand for?", opts: ["Availability", "Atomicity", "Accuracy", "Authentication"], ans: 1, exp: "Atomicity means a transaction executes completely or not at all." },
      { q: "Which JOIN returns only matching rows from both tables?", opts: ["LEFT JOIN", "RIGHT JOIN", "INNER JOIN", "FULL OUTER JOIN"], ans: 2, exp: "INNER JOIN outputs rows where the join condition matches in both tables." },
      { q: "Which normal form eliminates partial dependency on a composite primary key?", opts: ["1NF", "2NF", "3NF", "BCNF"], ans: 1, exp: "2NF requires 1NF and no partial dependency on part of a composite key." },
      { q: "Which SQL clause filters grouped aggregate results?", opts: ["WHERE", "HAVING", "ORDER BY", "GROUP BY"], ans: 1, exp: "HAVING filters groups after GROUP BY; WHERE filters rows before grouping." },
      { q: "What is a Foreign Key used for?", opts: ["Encrypting rows", "Linking two tables", "Speeding up CPU", "Deleting duplicates"], ans: 1, exp: "A Foreign Key references a Primary Key in another table for referential integrity." },
      { q: "Which SQL statement is used to modify existing rows?", opts: ["ALTER", "UPDATE", "MODIFY", "CHANGE"], ans: 1, exp: "UPDATE changes data values in existing rows; ALTER modifies table schema." },
      { q: "What does an index mainly improve in a database?", opts: ["Read/search speed", "Table size reduction", "Password hashing", "Backup frequency"], ans: 0, exp: "Indexes speed up SELECT queries at the cost of extra storage and write overhead." },
      { q: "Which constraint ensures a column does not contain duplicate values?", opts: ["CHECK", "DEFAULT", "UNIQUE", "INDEX"], ans: 2, exp: "UNIQUE prevents duplicate entries in a column (or column combination)." },
    ],
  },
  OS: {
    group: "Technical",
    title: "Operating Systems",
    subtitle: "Processes, deadlocks, scheduling & memory",
    color: "#db2777",
    bg: "#fdf2f8",
    questions: [
      { q: "What is a process in an Operating System?", opts: ["A file on disk", "A program in execution", "A CPU register", "A compiler warning"], ans: 1, exp: "A process is an active instance of a program currently loaded and running." },
      { q: "Which scheduling algorithm gives each process a fixed time quantum in turn?", opts: ["FCFS", "SJF", "Round Robin", "Priority"], ans: 2, exp: "Round Robin cycles through ready processes using equal time slices." },
      { q: "Which of the following is NOT a necessary condition for deadlock?", opts: ["Mutual Exclusion", "Hold and Wait", "Preemption", "Circular Wait"], ans: 2, exp: "Deadlock requires NO Preemption (not Preemption)." },
      { q: "What is thrashing in virtual memory?", opts: ["High CPU speed", "Excessive paging between RAM and disk", "File compression", "Disk formatting"], ans: 1, exp: "Thrashing occurs when the OS spends more time swapping pages than executing processes." },
      { q: "What is a thread sometimes called?", opts: ["Heavyweight process", "Lightweight process", "Kernel dump", "System boot"], ans: 1, exp: "Threads share the parent process address space, making context switches faster." },
      { q: "Which page replacement algorithm replaces the page not used for the longest time?", opts: ["FIFO", "LRU", "MRU", "Random"], ans: 1, exp: "Least Recently Used (LRU) evicts the page with the oldest last-access time." },
      { q: "What does a semaphore primarily solve?", opts: ["Virus scanning", "Process synchronization", "UI styling", "Disk partitioning"], ans: 1, exp: "Semaphores coordinate access to shared resources and prevent race conditions." },
      { q: "Which memory is volatile (loses data on power off)?", opts: ["ROM", "SSD", "RAM", "Hard Disk"], ans: 2, exp: "RAM requires continuous power to retain stored data." },
      { q: "What is the role of the OS kernel?", opts: ["Run browser plugins", "Manage hardware & core resources", "Compile Java code", "Host websites"], ans: 1, exp: "The kernel is the core layer managing CPU, memory, I/O devices, and system calls." },
      { q: "Which fragmentation occurs inside an allocated memory block?", opts: ["External", "Internal", "Virtual", "Logical"], ans: 1, exp: "Internal fragmentation is wasted unused space inside an assigned fixed partition." },
    ],
  },
  Mathematics: {
    group: "Aptitude",
    title: "Mathematics",
    subtitle: "Percentages, ratios, work, speed & probability",
    color: "#d97706",
    bg: "#fffbeb",
    questions: [
      { q: "What is 25% of 320?", opts: ["60", "70", "80", "90"], ans: 2, exp: "25% = 1/4, so 320 / 4 = 80." },
      { q: "A train travels 180 km in 3 hours. What is its average speed?", opts: ["50 km/h", "60 km/h", "65 km/h", "70 km/h"], ans: 1, exp: "Speed = Distance / Time = 180 / 3 = 60 km/h." },
      { q: "If an item costs ₹400 and is sold for ₹500, what is the profit percentage?", opts: ["20%", "25%", "30%", "15%"], ans: 1, exp: "Profit = ₹100. Profit % = (100 / 400) × 100 = 25%." },
      { q: "A can finish a job in 10 days, B in 15 days. Together they take how many days?", opts: ["5 days", "6 days", "7.5 days", "8 days"], ans: 1, exp: "Combined rate = 1/10 + 1/15 = 1/6, so 6 days." },
      { q: "What is the average of 12, 18, 24, 30, and 36?", opts: ["22", "24", "25", "26"], ans: 1, exp: "Sum = 120; Average = 120 / 5 = 24." },
      { q: "What is the probability of getting a head when tossing a fair coin?", opts: ["1/4", "1/3", "1/2", "1"], ans: 2, exp: "There is 1 favorable outcome (head) out of 2 possible outcomes." },
      { q: "Find the next number in the series: 2, 6, 12, 20, 30, ?", opts: ["36", "40", "42", "44"], ans: 2, exp: "Differences increase by +2 each time: +4, +6, +8, +10, +12 → 42." },
      { q: "If the ratio of boys to girls is 3:2 and total students are 50, how many girls are there?", opts: ["15", "20", "25", "30"], ans: 1, exp: "Girls = (2 / 5) × 50 = 20." },
      { q: "What is the simple interest on ₹1,000 at 10% per annum for 2 years?", opts: ["₹100", "₹150", "₹200", "₹210"], ans: 2, exp: "SI = (P × R × T) / 100 = (1000 × 10 × 2) / 100 = ₹200." },
      { q: "Solve for x: 3x - 7 = 14", opts: ["5", "6", "7", "8"], ans: 2, exp: "3x = 21 → x = 7." },
    ],
  },
  Reasoning: {
    group: "Aptitude",
    title: "Logical Reasoning",
    subtitle: "Series, coding-decoding, directions & relations",
    color: "#4f46e5",
    bg: "#eef2ff",
    questions: [
      { q: "If CAT is coded as DBU, how is DOG coded?", opts: ["EPH", "COF", "EOH", "DPH"], ans: 0, exp: "Each letter shifts +1 forward: D→E, O→P, G→H." },
      { q: "Find the odd one out: Apple, Mango, Carrot, Banana", opts: ["Apple", "Mango", "Carrot", "Banana"], ans: 2, exp: "Carrot is a vegetable; the other three are fruits." },
      { q: "Pointing to a boy, Amit says 'He is the son of my mother's only daughter.' Who is the boy to Amit?", opts: ["Brother", "Nephew", "Son", "Cousin"], ans: 1, exp: "My mother's only daughter is Amit's sister, so her son is Amit's nephew." },
      { q: "A person walks 5 km North, then turns right and walks 5 km. Which direction is he facing now?", opts: ["North", "South", "East", "West"], ans: 2, exp: "Turning right while facing North points directly East." },
      { q: "Find the next term: A, C, F, J, O, ?", opts: ["S", "T", "U", "V"], ans: 2, exp: "Gaps increase: +2, +3, +4, +5, +6 → O(15) + 6 = U(21)." },
      { q: "Doctor : Hospital :: Teacher : ?", opts: ["Office", "School", "Factory", "Station"], ans: 1, exp: "A doctor works in a hospital; a teacher works in a school." },
      { q: "If Monday is the 1st of a month, what day is the 15th?", opts: ["Sunday", "Monday", "Tuesday", "Wednesday"], ans: 1, exp: "15 - 1 = 14 days = exactly 2 weeks, so it is Monday again." },
      { q: "All roses are flowers. Some flowers are red. Which conclusion definitely follows?", opts: ["All roses are red", "Some roses are flowers", "No flower is red", "All flowers are roses"], ans: 1, exp: "Since all roses are flowers, some roses are definitely flowers." },
      { q: "Find the missing number: 3, 9, 27, 81, ?", opts: ["162", "216", "243", "324"], ans: 2, exp: "Each term is multiplied by 3: 81 × 3 = 243." },
      { q: "In a row of 10 students, Ravi is 4th from the left. What is his rank from the right?", opts: ["6th", "7th", "8th", "5th"], ans: 1, exp: "Rank from right = 10 - 4 + 1 = 7th." },
    ],
  },
};

const SUBJECT_KEYS = Object.keys(QUESTION_BANK);
const QUIZ_DURATION_SEC = 10 * 60;

function getStorageKey(user) {
  const uid = String(user?._id || user?.id || user?.user_id || localStorage.getItem("user_id") || "guest");
  return `nextround_practice_history_${uid}`;
}

export default function PracticeTestsTab({ user }) {
  const storageKey = useMemo(() => getStorageKey(user), [user]);
  const [history, setHistory] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(QUIZ_DURATION_SEC);
  const [result, setResult] = useState(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      setHistory(raw ? JSON.parse(raw) : []);
    } catch {
      setHistory([]);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!selectedSubject || result) return;
    if (timeLeft <= 0) {
      handleSubmit();
      return;
    }
    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSubject, result, timeLeft]);

  const startTest = (key) => {
    setSelectedSubject(key);
    setCurrentIdx(0);
    setAnswers({});
    setTimeLeft(QUIZ_DURATION_SEC);
    setResult(null);
  };

  const handleSubmit = () => {
    if (!selectedSubject) return;
    const bank = QUESTION_BANK[selectedSubject];
    let correct = 0;
    bank.questions.forEach((q, idx) => {
      if (answers[idx] === q.ans) correct += 1;
    });
    const total = bank.questions.length;
    const pct = Math.round((correct / total) * 100);
    const attempt = {
      id: Date.now(),
      subject: selectedSubject,
      group: bank.group,
      score: correct,
      total,
      pct,
      timeSpentSec: QUIZ_DURATION_SEC - timeLeft,
      date: new Date().toLocaleString(),
    };
    const nextHistory = [attempt, ...history].slice(0, 25);
    setHistory(nextHistory);
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextHistory));
    } catch {
      // ignore storage quota errors
    }
    // Sync attempt to backend so Organization Admin can view student scores in Reports
    const token = localStorage.getItem("access_token");
    if (token) {
      fetch(`${BACKEND_URL}/api/practice/attempts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          subject: selectedSubject,
          group: bank.group,
          score: correct,
          total,
          pct,
          time_spent_sec: QUIZ_DURATION_SEC - timeLeft,
        }),
      }).catch(() => {});
    }
    setResult(attempt);
  };

  const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  const getBestScore = (subject) => {
    const list = history.filter((h) => h.subject === subject);
    if (list.length === 0) return null;
    return Math.max(...list.map((h) => h.pct));
  };

  // ── RESULT VIEW ──
  if (selectedSubject && result) {
    const bank = QUESTION_BANK[selectedSubject];
    const badgeColor = result.pct >= 80 ? "#059669" : result.pct >= 50 ? "#d97706" : "#dc2626";
    const badgeBg = result.pct >= 80 ? "#ecfdf5" : result.pct >= 50 ? "#fffbeb" : "#fef2f2";
    const badgeText = result.pct >= 80 ? "Excellent" : result.pct >= 50 ? "Good" : "Needs Practice";

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "16px", padding: "24px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
          <div>
            <span style={{ fontSize: "11px", fontWeight: 800, color: bank.color, background: bank.bg, padding: "4px 10px", borderRadius: "999px" }}>
              {bank.group} • {bank.title}
            </span>
            <h2 style={{ fontSize: "24px", fontWeight: 900, color: "#0f172a", margin: "10px 0 4px" }}>
              Score: {result.score} / {result.total} ({result.pct}%)
            </h2>
            <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
              Time taken: {formatTime(result.timeSpentSec)} •{" "}
              <span style={{ color: badgeColor, background: badgeBg, fontWeight: 700, padding: "2px 8px", borderRadius: "6px" }}>
                {badgeText}
              </span>
            </p>
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <button onClick={() => startTest(selectedSubject)} style={{ background: "#f1f5f9", border: "1px solid #cbd5e1", color: "#0f172a", padding: "10px 16px", borderRadius: "10px", fontWeight: 700, cursor: "pointer" }}>
              Retake Test
            </button>
            <button onClick={() => { setSelectedSubject(null); setResult(null); }} style={{ background: "linear-gradient(135deg, #6d28d9, #7c3aed)", border: "none", color: "#fff", padding: "10px 18px", borderRadius: "10px", fontWeight: 700, cursor: "pointer" }}>
              ← All Subjects
            </button>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {bank.questions.map((q, idx) => {
            const picked = answers[idx];
            const isRight = picked === q.ans;
            return (
              <div key={idx} style={{ background: "#ffffff", border: `1px solid ${isRight ? "#bbf7d0" : "#fecaca"}`, borderRadius: "12px", padding: "16px" }}>
                <div style={{ fontWeight: 700, color: "#0f172a", marginBottom: "8px", fontSize: "14px" }}>
                  Q{idx + 1}. {q.q}
                </div>
                <div style={{ fontSize: "13px", marginBottom: "4px", color: isRight ? "#059669" : "#dc2626", fontWeight: 600 }}>
                  Your answer: {picked !== undefined ? q.opts[picked] : "Not answered"} {isRight ? "✓" : "✗"}
                </div>
                {!isRight && (
                  <div style={{ fontSize: "13px", color: "#059669", fontWeight: 700, marginBottom: "4px" }}>
                    Correct answer: {q.opts[q.ans]}
                  </div>
                )}
                <div style={{ fontSize: "12.5px", color: "#475569", background: "#f8fafc", padding: "8px 10px", borderRadius: "8px", marginTop: "6px" }}>
                  {q.exp}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ── ACTIVE QUIZ VIEW ──
  if (selectedSubject) {
    const bank = QUESTION_BANK[selectedSubject];
    const q = bank.questions[currentIdx];
    const answeredCount = Object.keys(answers).length;
    const progressPct = ((currentIdx + 1) / bank.questions.length) * 100;

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "16px", maxWidth: "820px", margin: "0 auto" }}>
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "14px", padding: "14px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
          <div>
            <span style={{ fontSize: "11px", fontWeight: 800, color: bank.color, background: bank.bg, padding: "3px 9px", borderRadius: "999px" }}>
              {bank.title}
            </span>
            <span style={{ marginLeft: "10px", fontSize: "13px", fontWeight: 700, color: "#475569" }}>
              Question {currentIdx + 1} of {bank.questions.length}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span style={{ fontSize: "13px", fontWeight: 800, color: timeLeft < 60 ? "#dc2626" : "#0f172a", background: timeLeft < 60 ? "#fef2f2" : "#f1f5f9", padding: "5px 12px", borderRadius: "8px" }}>
              ⏱ {formatTime(timeLeft)}
            </span>
            <button onClick={() => { if (window.confirm("Exit this test?")) setSelectedSubject(null); }} style={{ background: "none", border: "1px solid #cbd5e1", color: "#475569", padding: "5px 10px", borderRadius: "8px", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}>
              Exit
            </button>
          </div>
        </div>

        <div style={{ height: "6px", background: "#e2e8f0", borderRadius: "999px", overflow: "hidden" }}>
          <div style={{ width: `${progressPct}%`, height: "100%", background: bank.color, transition: "width 0.2s ease" }} />
        </div>

        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "16px", padding: "26px" }}>
          <h3 style={{ fontSize: "17px", fontWeight: 800, color: "#0f172a", margin: "0 0 18px", lineHeight: 1.45 }}>
            Q{currentIdx + 1}. {q.q}
          </h3>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {q.opts.map((opt, idx) => {
              const selected = answers[currentIdx] === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [currentIdx]: idx }))}
                  style={{
                    textAlign: "left",
                    padding: "13px 16px",
                    borderRadius: "10px",
                    border: selected ? `2px solid ${bank.color}` : "1px solid #cbd5e1",
                    background: selected ? bank.bg : "#ffffff",
                    color: "#0f172a",
                    fontSize: "14px",
                    fontWeight: selected ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  <strong style={{ marginRight: "8px", color: bank.color }}>{String.fromCharCode(65 + idx)}.</strong>
                  {opt}
                </button>
              );
            })}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "22px", flexWrap: "wrap", gap: "10px" }}>
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              style={{ background: "#f1f5f9", border: "1px solid #cbd5e1", color: "#334155", padding: "9px 16px", borderRadius: "9px", fontWeight: 700, cursor: currentIdx === 0 ? "not-allowed" : "pointer", opacity: currentIdx === 0 ? 0.5 : 1 }}
            >
              ← Previous
            </button>

            <span style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>
              Answered: {answeredCount} / {bank.questions.length}
            </span>

            {currentIdx < bank.questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => i + 1)}
                style={{ background: bank.color, border: "none", color: "#ffffff", padding: "9px 20px", borderRadius: "9px", fontWeight: 700, cursor: "pointer" }}
              >
                Next →
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                style={{ background: "linear-gradient(135deg, #059669, #10b981)", border: "none", color: "#ffffff", padding: "9px 22px", borderRadius: "9px", fontWeight: 800, cursor: "pointer" }}
              >
                Submit Test ✓
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── SUBJECT SELECTION VIEW ──
  const techKeys = SUBJECT_KEYS.filter((k) => QUESTION_BANK[k].group === "Technical");
  const aptKeys = SUBJECT_KEYS.filter((k) => QUESTION_BANK[k].group === "Aptitude");

  const renderCard = (key) => {
    const bank = QUESTION_BANK[key];
    const best = getBestScore(key);
    return (
      <div
        key={key}
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          padding: "18px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: "12px",
        }}
      >
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
            <span style={{ fontSize: "11px", fontWeight: 800, color: bank.color, background: bank.bg, padding: "3px 9px", borderRadius: "999px" }}>
              {bank.questions.length} MCQs • 10 min
            </span>
            {best !== null && (
              <span style={{ fontSize: "11px", fontWeight: 800, color: "#059669", background: "#ecfdf5", padding: "3px 8px", borderRadius: "999px" }}>
                Best: {best}%
              </span>
            )}
          </div>
          <h4 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: "0 0 4px" }}>{bank.title}</h4>
          <p style={{ fontSize: "12.5px", color: "#64748b", margin: 0 }}>{bank.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => startTest(key)}
          style={{
            background: bank.color,
            border: "none",
            color: "#ffffff",
            padding: "9px 14px",
            borderRadius: "9px",
            fontSize: "13px",
            fontWeight: 700,
            cursor: "pointer",
            width: "100%",
          }}
        >
          Start Test →
        </button>
      </div>
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* TECHNICAL SECTION */}
      <div>
        <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: "0 0 4px" }}>
          Technical Questions (C, C++, Java, Python, DBMS, OS)
        </h3>
        <p style={{ fontSize: "12.5px", color: "#64748b", margin: "0 0 12px" }}>
          Instant offline MCQ quizzes — zero wait time, detailed explanations after submit.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "14px" }}>
          {techKeys.map(renderCard)}
        </div>
      </div>

      {/* APTITUDE SECTION */}
      <div>
        <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: "0 0 4px" }}>
          Aptitude Test (Mathematics &amp; Reasoning)
        </h3>
        <p style={{ fontSize: "12.5px", color: "#64748b", margin: "0 0 12px" }}>
          Practice campus placement quantitative math and logical reasoning questions.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "14px" }}>
          {aptKeys.map(renderCard)}
        </div>
      </div>

      {/* RECENT ATTEMPTS */}
      {history.length > 0 && (
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "14px", padding: "18px", overflowX: "auto" }}>
          <h3 style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a", margin: "0 0 12px" }}>
            Your Recent Practice Scores
          </h3>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", textAlign: "left" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #e2e8f0", color: "#64748b", fontSize: "11px", textTransform: "uppercase" }}>
                <th style={{ padding: "8px" }}>Subject</th>
                <th style={{ padding: "8px" }}>Type</th>
                <th style={{ padding: "8px" }}>Score</th>
                <th style={{ padding: "8px" }}>Percentage</th>
                <th style={{ padding: "8px" }}>Date</th>
              </tr>
            </thead>
            <tbody>
              {history.slice(0, 8).map((h) => (
                <tr key={h.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "9px 8px", fontWeight: 700, color: "#0f172a" }}>{h.subject}</td>
                  <td style={{ padding: "9px 8px", color: "#475569" }}>{h.group}</td>
                  <td style={{ padding: "9px 8px", fontWeight: 700, color: "#0f172a" }}>{h.score} / {h.total}</td>
                  <td style={{ padding: "9px 8px", fontWeight: 800, color: h.pct >= 80 ? "#059669" : h.pct >= 50 ? "#d97706" : "#dc2626" }}>{h.pct}%</td>
                  <td style={{ padding: "9px 8px", color: "#64748b", fontSize: "12px" }}>{h.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

import { useState } from "react";
import "./App.css";

const SUPABASE_URL = "https://rlaqaomokwdnjcrxbxcx.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_IjoohrYJyoOXlgVqdLFBdw_iqSIegYN"; // ← Replace this!

async function supabaseAuth(endpoint, body) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/${endpoint}`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_ANON_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  return res.json();
}

function LoginPage({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async () => {
    setError("");
    setSuccess("");

    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }

    setLoading(true);

    try {
      const endpoint =
        mode === "login" ? "token?grant_type=password" : "signup";

      const data = await supabaseAuth(endpoint, { email, password });

      // ✅ Log full response for debugging
      console.log("Supabase response:", JSON.stringify(data, null, 2));

      // ✅ Handle Supabase error responses
      if (data.error || data.error_description) {
        setError(data.error_description || data.error?.message || "Authentication failed.");
        setLoading(false);
        return;
      }

      if (mode === "signup") {
        setSuccess("Account created! Please check your email to confirm, then log in.");
        setMode("login");
      } else {
        // ✅ Handle ALL known Supabase response shapes
        const accessToken =
          data.access_token ||
          data.session?.access_token ||
          data.token ||
          data.body?.access_token ||
          null;

        // ✅ If still no token, dump the full response as the error so user can report it
        if (!accessToken) {
          console.error("Full Supabase response (no token found):", data);
          setError(
            `Login failed: unexpected response. Raw: ${JSON.stringify(data).slice(0, 200)}`
          );
          setLoading(false);
          return;
        }

        const user =
          data.user ||
          data.session?.user ||
          data.body?.user ||
          { email };

        onLogin(user, accessToken);
      }
    } catch (err) {
      console.error("Login error:", err);
      setError("Network error. Please try again.");
    }

    setLoading(false);
  };

  return (
    <div className="page">
      <div className="card">
        <h1 className="title">
          {mode === "login" ? "Login" : "Create Account"}
        </h1>

        {error && <p className="error">{error}</p>}
        {success && <p className="success">{success}</p>}

        <input
          className="input"
          type="email"
          placeholder="Enter email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          className="input"
          type="password"
          placeholder="Enter password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button className="button" onClick={handleSubmit} disabled={loading}>
          {loading ? "Please wait..." : mode === "login" ? "Login" : "Signup"}
        </button>

        <p className="switch-text">
          {mode === "login"
            ? "Don't have an account?"
            : "Already have an account?"}
        </p>

        <button
          className="switch-button"
          onClick={() => {
            setError("");
            setSuccess("");
            setMode(mode === "login" ? "signup" : "login");
          }}
        >
          {mode === "login" ? "Signup" : "Login"}
        </button>
      </div>
    </div>
  );
}

function ContactPage({ user, token }) {
  const [form, setForm] = useState({
    name: "",
    email: user?.email || "",
    subject: "",
    message: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (key, value) => {
    setForm({ ...form, [key]: value });
  };

  const handleSubmit = async () => {
    const { name, email, subject, message } = form;

    if (!name || !email || !subject || !message) {
      setError("Please fill in all fields.");
      return;
    }

    // ✅ Guard against missing/invalid token before making request
    if (!token) {
      setError("Session expired. Please log out and log in again.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/contacts`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_ANON_KEY,
          // ✅ Token is now guaranteed to be a valid JWT string
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify(form),
      });

      if (res.ok) {
        setSuccess("Message sent successfully.");
        setForm({
          name: "",
          email: user?.email || "",
          subject: "",
          message: "",
        });
      } else {
        // ✅ Safely parse error — some Supabase errors return empty bodies
        let errorMsg = "Failed to send message.";
        try {
          const errorData = await res.json();
          console.error("Contact error:", errorData);
          errorMsg = errorData.message || errorData.hint || errorMsg;
        } catch {
          errorMsg = `Request failed with status ${res.status}`;
        }
        setError(errorMsg);
      }
    } catch (err) {
      console.error("Contact submit error:", err);
      setError("Network error. Please try again.");
    }

    setLoading(false);
  };

  return (
    <div className="page">
      <div className="card">
        <h1 className="title">Contact Form</h1>

        {error && <p className="error">{error}</p>}
        {success && <p className="success">{success}</p>}

        <input
          className="input"
          type="text"
          placeholder="Enter name"
          value={form.name}
          onChange={(e) => handleChange("name", e.target.value)}
        />

        <input
          className="input"
          type="email"
          placeholder="Enter email"
          value={form.email}
          onChange={(e) => handleChange("email", e.target.value)}
        />

        <input
          className="input"
          type="text"
          placeholder="Enter subject"
          value={form.subject}
          onChange={(e) => handleChange("subject", e.target.value)}
        />

        <textarea
          className="textarea"
          placeholder="Enter message"
          value={form.message}
          onChange={(e) => handleChange("message", e.target.value)}
        />

        <button className="button" onClick={handleSubmit} disabled={loading}>
          {loading ? "Sending..." : "Send Message"}
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);

  const handleLogin = (u, t) => {
    setUser(u);
    setToken(t);
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
  };

  return (
    <div>
      <div className="navbar">
        <h2 className="logo">My App</h2>
        {user && (
          <button className="logout-button" onClick={handleLogout}>
            Logout
          </button>
        )}
      </div>

      {!user ? (
        <LoginPage onLogin={handleLogin} />
      ) : (
        <ContactPage user={user} token={token} />
      )}
    </div>
  );
}
import React, { useEffect, useState } from "react";
import { KeyRound, Lock, LogIn, ShieldCheck, UserCheck, X } from "lucide-react";

export type RbacRole =
  | "PDMA_DUTY_OFFICER"
  | "NDMA_ADMINISTRATOR"
  | "DDMA_OFFICER"
  | "ML_ENGINEER"
  | "GOVERNANCE_AUDITOR"
  | "COMMUNITY_VIEWER";

export interface AuthUser {
  officer_id: string;
  display_name: string;
  role: RbacRole;
  agency: string;
  scope: string;
  permissions: {
    can_approve_relief: boolean;
    can_dispatch_alerts: boolean;
    can_log_intervention: boolean;
    can_run_models: boolean;
    can_view_audit: boolean;
    can_submit_grievance: boolean;
  };
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}

export const PUBLIC_VIEWER_SESSION: AuthSession = {
  token: "",
  user: {
    officer_id: "CITIZEN-PUBLIC",
    display_name: "Public Citizen",
    role: "COMMUNITY_VIEWER",
    agency: "Public Portal",
    scope: "Read-only live flood gauges/alerts & anonymous community issue reporting",
    permissions: {
      can_approve_relief: false,
      can_dispatch_alerts: false,
      can_log_intervention: false,
      can_run_models: false,
      can_view_audit: true,
      can_submit_grievance: true,
    },
  },
};

interface RoleEntry {
  officer_id: string;
  requires_passcode: boolean;
  demo_passcode: string | null;
  display_name: string;
  role: RbacRole;
  agency: string;
  scope: string;
  permissions: AuthUser["permissions"];
}

const FALLBACK_ACCOUNTS: RoleEntry[] = [
  {
    officer_id: "PDMA-SINDH-DO-04",
    requires_passcode: true,
    demo_passcode: "pdma@sindh",
    display_name: "PDMA Duty Officer",
    role: "PDMA_DUTY_OFFICER",
    agency: "PDMA Sindh",
    scope: "Approve relief kits, dispatch emergency alerts & manage live flood response",
    permissions: { can_approve_relief: true, can_dispatch_alerts: true, can_log_intervention: true, can_run_models: true, can_view_audit: true, can_submit_grievance: true },
  },
  {
    officer_id: "CITIZEN-PUBLIC",
    requires_passcode: false,
    demo_passcode: null,
    display_name: "Public Citizen",
    role: "COMMUNITY_VIEWER",
    agency: "Public Portal",
    scope: "Read-only live flood gauges/alerts & anonymous community issue reporting (no passcode)",
    permissions: { can_approve_relief: false, can_dispatch_alerts: false, can_log_intervention: false, can_run_models: false, can_view_audit: true, can_submit_grievance: true },
  },
];

interface Props {
  open: boolean;
  apiBase: string;
  backendConnected: boolean;
  currentSession: AuthSession;
  onClose: () => void;
  onSignedIn: (session: AuthSession) => void;
  onAuditUpdated: () => void;
}

export const LoginModal: React.FC<Props> = ({
  open,
  apiBase,
  backendConnected,
  currentSession,
  onClose,
  onSignedIn,
  onAuditUpdated,
}) => {
  const [rolesList, setRolesList] = useState<RoleEntry[]>(FALLBACK_ACCOUNTS);
  const [username, setUsername] = useState("PDMA-SINDH-DO-04");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !backendConnected) return;
    let cancelled = false;
    fetch(`${apiBase}/api/auth/roles`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!cancelled && Array.isArray(json?.roles)) {
          setRolesList(json.roles);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open, backendConnected, apiBase]);

  if (!open) return null;

  const performLogin = async (u: string, p: string) => {
    setBusy(true);
    setErrorMsg(null);
    if (backendConnected) {
      try {
        const res = await fetch(`${apiBase}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: u.trim(), password: p }),
        });
        const body = await res.json().catch(() => ({}));
        onAuditUpdated();
        if (!res.ok) {
          setErrorMsg(body?.detail || `Sign-in failed (HTTP ${res.status}).`);
          setBusy(false);
          return;
        }
        onSignedIn({ token: body.token, user: body.user });
        setPassword("");
        setBusy(false);
        onClose();
        return;
      } catch {
        // Fallback below if server disconnected mid-request
      }
    }
    const found = rolesList.find(
      (a) =>
        a.officer_id.toUpperCase() === u.trim().toUpperCase() &&
        (!a.requires_passcode || a.demo_passcode === p)
    );
    if (!found) {
      setErrorMsg("Invalid Officer ID or Passcode.");
      setBusy(false);
      return;
    }
    onSignedIn({
      token: `OFFLINE-MVP-${found.role}`,
      user: {
        officer_id: found.officer_id,
        display_name: found.display_name,
        role: found.role,
        agency: found.agency,
        scope: found.scope,
        permissions: found.permissions,
      },
    });
    setPassword("");
    setBusy(false);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLogin(username, password);
  };

  const pdmaAcc = rolesList.find((a) => a.role === "PDMA_DUTY_OFFICER") || FALLBACK_ACCOUNTS[0];
  const citizenAcc = rolesList.find((a) => a.role === "COMMUNITY_VIEWER") || FALLBACK_ACCOUNTS[1];
  const isPdmaActive = currentSession.user.role === "PDMA_DUTY_OFFICER";
  const isCitizenActive = currentSession.user.role === "COMMUNITY_VIEWER";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="PDMA Officer Sign-In"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 2000,
        background: "rgba(15, 41, 61, 0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
      onClick={onClose}
    >
      <div
        className="card"
        style={{
          maxWidth: "540px",
          width: "100%",
          maxHeight: "90vh",
          overflowY: "auto",
          margin: 0,
          boxShadow: "0 20px 50px rgba(0,0,0,0.25)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <KeyRound size={20} color="#216e3f" />
            <div>
              <h2 style={{ margin: 0, color: "#0f293d" }}>PDMA Officer Sign-In</h2>
              <p className="card-subtitle" style={{ margin: 0, fontSize: "0.78rem" }}>
                Public citizens need no password; PDMA Officer passcode is required to approve relief kits &amp; alerts.
              </p>
            </div>
          </div>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close sign-in modal">
            <X size={15} />
          </button>
        </div>

        <div className="alert-box alert-info" style={{ fontSize: "0.78rem", marginBottom: "0.85rem" }}>
          <strong>Current Mode:</strong> {currentSession.user.display_name} (
          <span className="mono">{currentSession.user.officer_id}</span>)
        </div>

        {errorMsg && (
          <div className="alert-box alert-error" style={{ fontSize: "0.81rem", marginBottom: "0.75rem" }}>
            <strong>Sign-In Rejected:</strong> {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ marginBottom: "1rem" }}>
          <div className="form-grid" style={{ gridTemplateColumns: "1fr 1fr auto", alignItems: "end" }}>
            <div className="field">
              <label>PDMA Officer ID</label>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="PDMA-SINDH-DO-04"
                required
              />
            </div>
            <div className="field">
              <label>Passcode</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter PDMA passcode"
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={busy} style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
              <LogIn size={14} /> {busy ? "Checking..." : "Sign In"}
            </button>
          </div>
        </form>

        <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "0.85rem", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(215px, 1fr))", gap: "0.6rem" }}>
          {/* Card 1: PDMA Duty Officer (Passcode-protected) */}
          <div
            style={{
              border: isPdmaActive ? "2px solid #216e3f" : "1px solid #cbd5e1",
              background: isPdmaActive ? "#f0fdf4" : "#fff",
              borderRadius: "8px",
              padding: "0.65rem 0.75rem",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "0.45rem",
            }}
          >
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: "0.83rem", color: "#0f293d" }}>PDMA Duty Officer</strong>
                <span className="badge badge-green" style={{ fontSize: "0.64rem" }}>Passcode Required</span>
              </div>
              <div className="mono" style={{ fontSize: "0.71rem", color: "#475569", marginTop: "0.2rem" }}>
                ID: {pdmaAcc.officer_id} · PW: {pdmaAcc.demo_passcode || "pdma@sindh"}
              </div>
              <div style={{ fontSize: "0.71rem", color: "#64748b", marginTop: "0.2rem" }}>{pdmaAcc.scope}</div>
            </div>
            <div style={{ display: "flex", gap: "0.35rem" }}>
              <button
                type="button"
                className={`btn btn-sm ${isPdmaActive ? "btn-primary" : ""}`}
                style={{ flex: 1, fontSize: "0.73rem" }}
                disabled={busy}
                onClick={() => {
                  const pw = pdmaAcc.demo_passcode || "pdma@sindh";
                  setUsername(pdmaAcc.officer_id);
                  setPassword(pw);
                  void performLogin(pdmaAcc.officer_id, pw);
                }}
              >
                {isPdmaActive ? (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                    <UserCheck size={12} /> Signed In
                  </span>
                ) : (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                    <ShieldCheck size={12} /> Quick PDMA Sign-In
                  </span>
                )}
              </button>
              <button
                type="button"
                className="btn btn-sm"
                title="Fill Officer ID & passcode above"
                onClick={() => {
                  setUsername(pdmaAcc.officer_id);
                  setPassword(pdmaAcc.demo_passcode || "pdma@sindh");
                }}
              >
                <Lock size={12} />
              </button>
            </div>
          </div>

          {/* Card 2: Public Citizen (No Passcode Needed) */}
          <div
            style={{
              border: isCitizenActive ? "2px solid #0369a1" : "1px solid #cbd5e1",
              background: isCitizenActive ? "#f0f9ff" : "#fff",
              borderRadius: "8px",
              padding: "0.65rem 0.75rem",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "0.45rem",
            }}
          >
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: "0.83rem", color: "#0f293d" }}>Public Citizen</strong>
                <span className="badge badge-blue" style={{ fontSize: "0.64rem" }}>No Passcode</span>
              </div>
              <div style={{ fontSize: "0.71rem", color: "#475569", marginTop: "0.2rem" }}>
                Open public access — cannot approve kits or sign alerts.
              </div>
              <div style={{ fontSize: "0.71rem", color: "#64748b", marginTop: "0.2rem" }}>{citizenAcc.scope}</div>
            </div>
            <button
              type="button"
              className={`btn btn-sm ${isCitizenActive ? "btn-primary" : ""}`}
              style={{ width: "100%", fontSize: "0.73rem" }}
              disabled={busy}
              onClick={() => void performLogin(citizenAcc.officer_id, "")}
            >
              {isCitizenActive ? "Active Public View" : "Continue as Public Citizen"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

import { useMemo, useState } from "react";

const STATUS_LABELS = {
  new: "New",
  read: "Read",
  replied: "Replied"
};

function formatWhatsAppReply(msg) {
  const digits = (msg.phone || "").replace(/[^\d+]/g, "");
  const text = encodeURIComponent(
    `Hello ${msg.name}, thank you for contacting K's Farm regarding "${msg.interest}".`
  );
  return `https://wa.me/${digits.replace(/^\+/, "")}?text=${text}`;
}

export default function MessagesDashboard({
  messages,
  loading = false,
  needsAuth = false,
  authError = "",
  isCloudConnected = false,
  onAuthenticate,
  onRefresh,
  onUpdateStatus,
  onDeleteMessage,
  onClearAll,
  onBackToSite
}) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [passwordInput, setPasswordInput] = useState("");

  const counts = useMemo(() => {
    return messages.reduce(
      (acc, m) => {
        acc.total += 1;
        if (m.status === "new") acc.new += 1;
        if (m.status === "replied") acc.replied += 1;
        return acc;
      },
      { total: 0, new: 0, replied: 0 }
    );
  }, [messages]);

  const filteredMessages = useMemo(() => {
    const q = query.trim().toLowerCase();
    return messages.filter((m) => {
      if (filter !== "all" && m.status !== filter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.interest.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q)
      );
    });
  }, [messages, filter, query]);

  const exportCsv = () => {
    if (!messages.length) return;
    const escape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [
      ["Date", "Name", "Phone", "Interest", "Status", "Message"].join(","),
      ...messages.map((m) =>
        [
          escape(new Date(m.createdAt).toLocaleString()),
          escape(m.name),
          escape(m.phone),
          escape(m.interest),
          escape(m.status),
          escape(m.message)
        ].join(",")
      )
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ks-farm-enquiries.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="dashboard-shell">
      <header className="site-header">
        <div className="header-inner">
          <a
            href="#top"
            className="site-logo"
            aria-label="K's Farm Home"
            onClick={(e) => {
              e.preventDefault();
              onBackToSite();
            }}
          >
            <img
              src="/images/logo.png"
              alt="K's Farm"
              width="600"
              height="400"
              className="site-logo-img"
            />
          </a>

          <div className="dashboard-header-actions">
            <button type="button" className="btn btn-secondary" onClick={onBackToSite}>
              &larr; Back to Website
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        <div className="container">
          <div className="dashboard-top">
            <div>
              <p className="section-kicker">Enquiries Inbox</p>
              <h1>Messages Dashboard</h1>
              <p className="dashboard-subtitle">
                View and manage enquiries submitted through your contact form.
              </p>
            </div>
            <div className="dashboard-top-buttons">
              {onRefresh && !needsAuth && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={onRefresh}
                  disabled={loading}
                >
                  {loading ? "Refreshing..." : "Refresh"}
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary"
                onClick={exportCsv}
                disabled={!messages.length || needsAuth}
              >
                Export CSV
              </button>
              {messages.length > 0 && !needsAuth && (
                <button
                  type="button"
                  className="btn btn-danger-outline"
                  onClick={onClearAll}
                >
                  Clear All
                </button>
              )}
            </div>
          </div>

          {needsAuth ? (
            <form
              className="dashboard-auth-card"
              onSubmit={(e) => {
                e.preventDefault();
                onAuthenticate?.(passwordInput);
              }}
            >
              <h2>Admin Sign-In</h2>
              <p>Enter your dashboard password (`ADMIN_PASSWORD`) to view visitor enquiries.</p>
              <div className="field">
                <label htmlFor="admin-pw">Password</label>
                <input
                  id="admin-pw"
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  required
                />
              </div>
              {authError && <p className="dashboard-auth-error">{authError}</p>}
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? "Signing in..." : "Unlock Dashboard"}
              </button>
            </form>
          ) : (
            <>

          <dl className="dashboard-stats">
            <div className="dashboard-stat-card">
              <dt>Total Enquiries</dt>
              <dd>{counts.total}</dd>
            </div>
            <div className="dashboard-stat-card">
              <dt>Unread (New)</dt>
              <dd>{counts.new}</dd>
            </div>
            <div className="dashboard-stat-card">
              <dt>Replied</dt>
              <dd>{counts.replied}</dd>
            </div>
          </dl>

          <div className="dashboard-toolbar">
            <div className="dashboard-filters" role="tablist" aria-label="Filter messages by status">
              {["all", "new", "read", "replied"].map((key) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={filter === key}
                  className={`dashboard-filter-btn${filter === key ? " is-active" : ""}`}
                  onClick={() => setFilter(key)}
                >
                  {key === "all" ? "All" : STATUS_LABELS[key]}
                </button>
              ))}
            </div>

            <search className="dashboard-search">
              <label htmlFor="msg-search" className="visually-hidden">
                Search messages
              </label>
              <input
                id="msg-search"
                type="search"
                placeholder="Search by name, phone, or topic..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </search>
          </div>

          {filteredMessages.length === 0 ? (
            <div className="dashboard-empty">
              <h2>No messages {filter !== "all" ? `marked "${STATUS_LABELS[filter]}"` : "yet"}</h2>
              <p>
                {messages.length === 0
                  ? "Enquiries submitted on the contact form will appear here."
                  : "Try clearing your search or switching the status filter."}
              </p>
              {messages.length === 0 && (
                <button type="button" className="btn btn-primary" onClick={onBackToSite}>
                  Go to Contact Form
                </button>
              )}
            </div>
          ) : (
            <ul className="dashboard-list">
              {filteredMessages.map((msg) => (
                <li key={msg.id} className={`message-card status-${msg.status}`}>
                  <div className="message-card-head">
                    <div>
                      <h3>{msg.name}</h3>
                      <p className="message-meta">
                        <a href={`tel:${msg.phone}`}>{msg.phone}</a>
                        {" · "}
                        <span>{msg.interest}</span>
                        {" · "}
                        <time dateTime={msg.createdAt}>
                          {new Date(msg.createdAt).toLocaleString()}
                        </time>
                      </p>
                    </div>

                    <div className="message-status-wrap">
                      <label htmlFor={`status-${msg.id}`} className="visually-hidden">
                        Status for {msg.name}
                      </label>
                      <select
                        id={`status-${msg.id}`}
                        value={msg.status}
                        onChange={(e) => onUpdateStatus(msg.id, e.target.value)}
                        className="status-select"
                      >
                        <option value="new">New</option>
                        <option value="read">Read</option>
                        <option value="replied">Replied</option>
                      </select>
                    </div>
                  </div>

                  <p className="message-body">{msg.message}</p>

                  <div className="message-card-actions">
                    <a
                      href={formatWhatsAppReply(msg)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary btn-sm"
                      onClick={() => onUpdateStatus(msg.id, "replied")}
                    >
                      Reply on WhatsApp
                    </a>
                    <a
                      href={`tel:${msg.phone}`}
                      className="btn btn-secondary btn-sm"
                    >
                      Call {msg.phone}
                    </a>
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => onDeleteMessage(msg.id)}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <p className="dashboard-storage-note">
            {isCloudConnected
              ? "Connected to Vercel storage — enquiries from all visitors across any device appear here."
              : "Showing enquiries saved in this browser. On Vercel, add Upstash Redis (KV) in Storage to sync enquiries from all visitors."}
          </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

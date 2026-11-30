import { ArrowLeft, ArrowRight, BookOpen, LoaderCircle, MessageCircle, Plus, Send, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, postJson } from "../api";
import { useAuth } from "../AuthContext";

const suggestions = [
  "Help me understand a tricky topic",
  "Make me a study plan for this week",
  "Quiz me on something I'm learning",
];

function Message({ message }) {
  const assistant = message.role === "assistant";
  return (
    <article className={`chat-message ${assistant ? "assistant-message" : "student-message"}`}>
      <div className={`message-avatar ${assistant ? "assistant-avatar" : "student-avatar"}`}>
        {assistant ? <BookOpen size={16} /> : <span>Y</span>}
      </div>
      <div className="message-body">
        <div className="message-author">{assistant ? "Scholar" : "You"}</div>
        <div className="message-content">
          {assistant ? <ReactMarkdown>{message.content}</ReactMarkdown> : <p>{message.content}</p>}
        </div>
      </div>
    </article>
  );
}

export default function ChatPage() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingChat, setLoadingChat] = useState(Boolean(conversationId));
  const [error, setError] = useState("");
  const [metadata, setMetadata] = useState(null);
  const textareaRef = useRef(null);
  const bottomRef = useRef(null);
  const name = user?.fullName?.trim().split(/\s+/)[0] || "there";

  const loadConversations = useCallback(() => {
    api("/api/chats")
      .then((data) => setConversations(data.conversations))
      .catch((requestError) => setError(requestError.message));
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      setLoadingChat(false);
      setError("");
      return;
    }
    let active = true;
    setLoadingChat(true);
    setError("");
    api(`/api/chats/${conversationId}`)
      .then((data) => {
        if (active) setMessages(data.conversation.messages);
      })
      .catch((requestError) => {
        if (active) {
          setMessages([]);
          setError(requestError.message);
        }
      })
      .finally(() => {
        if (active) setLoadingChat(false);
      });
    return () => {
      active = false;
    };
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  async function sendMessage(text = draft) {
    const message = text.trim();
    if (!message || busy) return;
    setDraft("");
    setError("");
    setBusy(true);
    try {
      const result = conversationId
        ? await postJson(`/api/chats/${conversationId}/messages`, { message })
        : await postJson("/api/chats", { message });
      setMessages(result.conversation.messages);
      setMetadata(result.metadata);
      loadConversations();
      if (!conversationId) navigate(`/app/chat/${result.conversation.id}`, { replace: true });
    } catch (requestError) {
      setError(requestError.message);
      setDraft(message);
    } finally {
      setBusy(false);
      textareaRef.current?.focus();
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="chat-page">
      <aside className="chat-history">
        <div className="chat-history-heading">
          <div><span className="eyebrow muted-eyebrow">YOUR STUDY SPACE</span><h2>Conversations</h2></div>
          <Link className="new-chat-button" to="/app/chat" aria-label="Start a new chat"><Plus size={17} /></Link>
        </div>
        <Link to="/app" className="back-link chat-back-link"><ArrowLeft size={14} /> Overview</Link>
        <div className="history-list">
          {conversations.map((conversation) => (
            <Link key={conversation.id} to={`/app/chat/${conversation.id}`} className={`history-item ${conversation.id === conversationId ? "active" : ""}`}>
              <MessageCircle size={16} />
              <span>{conversation.title}</span>
            </Link>
          ))}
          {!conversations.length && <p className="history-empty">Your conversations will show up here.</p>}
        </div>
        <div className="history-footer"><Sparkles size={14} /> A curious mind goes far.</div>
      </aside>

      <section className="chat-workspace">
        <header className="chat-topbar">
          <div><div className="chat-title"><span className="chat-title-icon"><BookOpen size={16} /></span> Scholar AI</div><span className="chat-subtitle">A thoughtful study partner</span></div>
          <span className="ai-ready"><span className="online-dot" /> Ready to help</span>
        </header>

        <div className={`chat-scroll-area ${messages.length ? "has-messages" : ""}`}>
          {loadingChat ? (
            <div className="chat-loading"><span className="loader" /> Opening this conversation...</div>
          ) : messages.length ? (
            <div className="message-list">
              {messages.map((message, index) => <Message key={`${message.role}-${index}`} message={message} />)}
              {busy && <div className="typing-indicator"><span className="message-avatar assistant-avatar"><BookOpen size={16} /></span><span><i /><i /><i /></span><small>Scholar is thinking</small></div>}
              <div ref={bottomRef} />
            </div>
          ) : (
            <div className="chat-empty-state">
              <div className="empty-orbit"><span className="empty-orbit-icon"><BookOpen size={27} /></span><i className="orbit-dot orbit-dot-one" /><i className="orbit-dot orbit-dot-two" /></div>
              <div className="eyebrow muted-eyebrow"><Sparkles size={13} /> LET'S MAKE SOMETHING CLICK</div>
              <h1>Hey {name}, what's<br />on your mind?</h1>
              <p>Ask a question, share what you're working on, or tell me where you'd like to begin.</p>
              <div className="suggestion-list">
                {suggestions.map((suggestion) => <button key={suggestion} onClick={() => sendMessage(suggestion)} disabled={busy}><span>{suggestion}</span><ArrowRight size={15} /></button>)}
              </div>
            </div>
          )}
        </div>

        {metadata?.sources?.length > 0 && <div className="source-chips"><BookOpen size={13} /> Based on {metadata.sources.slice(0, 3).join(", ")}</div>}
        {error && <div className="chat-error" role="alert">{error}</div>}
        <form className="chat-composer" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
          <textarea
            ref={textareaRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question or share what you're working on..."
            rows={1}
            maxLength={4000}
            disabled={busy || loadingChat}
            aria-label="Message Scholar"
          />
          <div className="composer-bottom">
            <span><Sparkles size={13} /> Scholar can help with concepts, study plans, and more</span>
            <button className="send-button" type="submit" disabled={!draft.trim() || busy || loadingChat} aria-label="Send message">
              {busy ? <LoaderCircle className="spin" size={17} /> : <Send size={16} />}
            </button>
          </div>
        </form>
        <div className="chat-disclaimer">Scholar can make mistakes. Double-check important information.</div>
      </section>
    </div>
  );
}

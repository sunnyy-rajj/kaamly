import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageSquare, Send } from 'lucide-react';

import Button from '../../components/ui/Button.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Alert from '../../components/ui/Alert.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { Loader } from '../../components/ui/Loader.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useApi from '../../hooks/useApi.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import { getErrorMessage, messagesApi } from '../../services/api.js';
import { formatDateTime, timeAgo } from '../../utils/format.js';

/** Shared inbox for workers and employers. */
export default function Messages() {
  const { t } = useLanguage();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  useDocumentTitle(t('messages.title'));

  const { data: conversationsData, loading, error, refetch } = useApi(
    () => messagesApi.conversations(),
    []
  );

  const activeId = Number(searchParams.get('c')) || conversationsData?.conversations[0]?.id || null;

  const [thread, setThread] = useState(null);
  const [threadError, setThreadError] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);

  // Load the selected conversation, then poll for new messages.
  useEffect(() => {
    if (!activeId) return undefined;
    let cancelled = false;

    const load = async () => {
      try {
        const result = await messagesApi.thread(activeId);
        if (!cancelled) {
          setThread(result);
          setThreadError('');
        }
      } catch (loadError) {
        if (!cancelled) setThreadError(getErrorMessage(loadError));
      }
    };

    setThread(null);
    load();
    messagesApi.markRead(activeId).then(() => refetch()).catch(() => {});
    const timer = window.setInterval(load, 12000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [thread?.messages.length]);

  const send = async (event) => {
    event.preventDefault();
    const body = draft.trim();
    if (!body || !activeId) return;

    setSending(true);
    try {
      const result = await messagesApi.send(activeId, body);
      setDraft('');
      setThread((current) =>
        current ? { ...current, messages: [...current.messages, result.message] } : current
      );
    } catch (sendError) {
      toast.error(getErrorMessage(sendError));
    } finally {
      setSending(false);
    }
  };

  const conversations = conversationsData?.conversations || [];
  const activeConversation = conversations.find((item) => item.id === activeId);

  if (loading) return <Loader label={t('common.loading')} />;

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>{t('messages.title')}</h1>
          <p>Conversations are private between you and the other person.</p>
        </div>
      </div>

      {error && (
        <Alert type="error" title={error}>
          <Button size="sm" variant="outline" onClick={refetch}>
            {t('common.retry')}
          </Button>
        </Alert>
      )}

      {!error && conversations.length === 0 ? (
        <EmptyState icon={MessageSquare} title={t('messages.empty')} text={t('messages.emptyText')} />
      ) : (
        <div className={`messenger ${activeConversation ? 'has-active' : ''}`}>
          <aside className="messenger-list">
            {conversations.map((conversation) => (
              <button
                key={conversation.id}
                type="button"
                className={`conversation-item ${conversation.id === activeId ? 'active' : ''}`}
                onClick={() => setSearchParams({ c: String(conversation.id) })}
              >
                <Avatar src={conversation.otherParty.avatarUrl} name={conversation.otherParty.name} size="md" />
                <span className="conversation-text">
                  <strong>{conversation.otherParty.name}</strong>
                  <span className="conversation-job">{conversation.jobTitle}</span>
                  <span className="conversation-preview">
                    {conversation.lastMessage || t('messages.noMessages')}
                  </span>
                </span>
                <span className="conversation-meta">
                  <span className="mini-time">{timeAgo(conversation.lastMessageAt || conversation.createdAt)}</span>
                  {conversation.unreadCount > 0 && (
                    <span className="badge-dot">{conversation.unreadCount}</span>
                  )}
                </span>
              </button>
            ))}
          </aside>

          <section className="messenger-thread">
            {!activeId ? (
              <p className="muted-text thread-empty">{t('messages.selectConversation')}</p>
            ) : threadError ? (
              <Alert type="error">{threadError}</Alert>
            ) : !thread ? (
              <Loader compact label={t('common.loading')} />
            ) : (
              <>
                <header className="thread-header">
                  <Avatar src={thread.conversation.otherParty.avatarUrl} name={thread.conversation.otherParty.name} size="sm" />
                  <div>
                    <strong>{thread.conversation.otherParty.name}</strong>
                    <span>{thread.conversation.jobTitle}</span>
                  </div>
                  <button
                    type="button"
                    className="link-button mobile-back"
                    onClick={() => setSearchParams({})}
                  >
                    All
                  </button>
                </header>

                <div className="thread-messages" ref={scrollRef}>
                  {thread.messages.length === 0 && (
                    <p className="muted-text thread-empty">{t('messages.noMessages')}</p>
                  )}
                  {thread.messages.map((message) => (
                    <div key={message.id} className={`bubble-row ${message.isMine ? 'mine' : ''}`}>
                      <div className="bubble">
                        <p>{message.body}</p>
                        <span className="bubble-time">{formatDateTime(message.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <form className="thread-composer" onSubmit={send}>
                  <input
                    className="input"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder={t('messages.typeMessage')}
                    maxLength={2000}
                    aria-label={t('messages.typeMessage')}
                  />
                  <Button type="submit" icon={Send} loading={sending} disabled={!draft.trim()}>
                    {t('messages.sendMessage')}
                  </Button>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

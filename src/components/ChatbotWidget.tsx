
import { LocaleElement as L } from '../i18n/LocaleProvider';
import { FiMessageSquare, FiZap, FiPackage, FiX } from 'react-icons/fi';
import { useState, useEffect, useRef } from 'react';
import { api } from '../lib/api';

export interface ChatbotContextProps {
  page?: string;
  step?: number;
  projectType?: 'solar' | 'wind' | 'hybrid';
  systemType?: 'on-grid' | 'off-grid' | 'hybrid-grid';
  connectedLoadW?: number;
  dailyConsumptionKwh?: number;
  rooftopAreaSqFt?: number;
  rooftopType?: string;
  validationError?: string;
  orderNumber?: string;
}

interface Message {
  sender: 'user' | 'assistant';
  text: string;
  actionSuggestion?: string;
  timestamp: string;
}

export function ChatbotWidget({ context }: { context?: ChatbotContextProps }) {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<'org_support' | 'technical_assistant'>('technical_assistant');
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'assistant',
      text: 'Hello! I am your SolarAgent Pro AI Assistant. You can ask me technical sizing questions about your renewable system, or switch to Organization Support to check order status, warranties, and service details.',
      actionSuggestion: 'Try asking about On-Grid vs Off-Grid, or type an Order Number to track status.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // If there is a validation error passed from the parent page, notify the user in technical mode
  useEffect(() => {
    if (context?.validationError && isOpen && mode === 'technical_assistant') {
      void sendContextAlert(`Validation error: ${context.validationError}`);
    }
  }, [context?.validationError]);

  async function sendContextAlert(errorMsg: string) {
    try {
      const res = await api<{ reply: string; actionSuggestion?: string }>('/chat', {
        method: 'POST',
        body: JSON.stringify({
          mode: 'technical_assistant',
          message: errorMsg,
          context: { ...context, validationError: errorMsg },
        }),
      });
      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: res.reply,
          actionSuggestion: res.actionSuggestion,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch {
      // ignore
    }
  }

  async function handleSend(textToSend?: string) {
    const text = (textToSend || inputMessage).trim();
    if (!text || loading) return;

    const userTimestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setMessages((prev) => [...prev, { sender: 'user', text, timestamp: userTimestamp }]);
    setInputMessage('');
    setLoading(true);

    try {
      const res = await api<{ reply: string; actionSuggestion?: string }>('/chat', {
        method: 'POST',
        body: JSON.stringify({
          mode,
          message: text,
          context,
        }),
      });

      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: res.reply,
          actionSuggestion: res.actionSuggestion,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: 'I am temporarily unable to connect to the assistant service. Please try again in a moment.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const promptChips =
    mode === 'org_support'
      ? [
          'What warranties are included?',
          'What payment methods do you support?',
          'Where is your headquarters located?',
          'Check order ORD-12345',
        ]
      : [
          'What is High-Grid architecture?',
          'How is suitability calculated?',
          'Explain surge power for motors',
          'What is Peak Sun Hours in Bangladesh?',
        ];

  return (
    <L as="div" className="chatbot-widget-container">
      {!isOpen && (
        <L as="button"
          className="chatbot-fab"
          onClick={() => setIsOpen(true)}
          title="Open SolarAgent AI Assistant"
          aria-label="Open AI Assistant"
        >
          <L as="span" className="chatbot-fab-icon"><FiMessageSquare aria-hidden="true" /></L>
          <L as="span" className="chatbot-fab-text">AI Assistant</L>
          {context?.validationError && <L as="span" className="chatbot-fab-badge">!</L>}
        </L>
      )}

      {isOpen && (
        <L as="div" className="chatbot-window" role="dialog" aria-label="SolarAgent assistant">
          <L as="div" className="chatbot-header">
            <L as="div" className="chatbot-header-info">
              <L as="span" className="chatbot-header-avatar"><FiMessageSquare aria-hidden="true" /></L>
              <L as="div">
                <L as="strong">SolarAgent Pro Assistant</L>
                <L as="small">{mode === 'org_support' ? 'Mode A: Organization Support' : 'Mode B: Technical Assistant'}</L>
              </L>
            </L>
            <L as="button" className="chatbot-close-btn" onClick={() => setIsOpen(false)} title="Close assistant">
              <FiX aria-hidden="true" />
            </L>
          </L>

          <L as="div" className="chatbot-mode-tabs">
            <L as="button"
              className={`chatbot-tab ${mode === 'technical_assistant' ? 'active' : ''}`}
              onClick={() => setMode('technical_assistant')}
            >
              <FiZap aria-hidden="true" /> Technical assistant
            </L>
            <L as="button"
              className={`chatbot-tab ${mode === 'org_support' ? 'active' : ''}`}
              onClick={() => setMode('org_support')}
            >
              <FiPackage aria-hidden="true" /> Orders & support
            </L>
          </L>

          <L as="div" className="chatbot-context-banner">
            <L as="span" className="context-indicator">Context Active</L>
            <L as="span">
              {context?.projectType ? context.projectType.toUpperCase() : 'SOLAR'} ·{' '}
              {context?.systemType ? context.systemType.toUpperCase() : 'ON-GRID'}
              {context?.step ? ` · Step ${context.step}` : ''}
            </L>
          </L>

          <L as="div" className="chatbot-messages">
            {messages.map((m, idx) => (
              <L as="div" key={idx} className={`chat-message ${m.sender}`}>
                <L as="div" className="chat-bubble">
                  <L as="div" className="chat-text" style={{ whiteSpace: 'pre-wrap' }}>
                    {m.text}
                  </L>
                  {m.actionSuggestion && (
                    <L as="div" className="chat-suggestion">
                      <L as="em">💡 {m.actionSuggestion}</L>
                    </L>
                  )}
                  <L as="div" className="chat-timestamp">{m.timestamp}</L>
                </L>
              </L>
            ))}
            {loading && (
              <L as="div" className="chat-message assistant">
                <L as="div" className="chat-bubble loading-bubble">
                  <L as="span" className="dot"></L>
                  <L as="span" className="dot"></L>
                  <L as="span" className="dot"></L>
                </L>
              </L>
            )}
            <L as="div" ref={messagesEndRef} />
          </L>

          <L as="div" className="chatbot-chips">
            {promptChips.map((chip, i) => (
              <L as="button" key={i} className="chip-btn" onClick={() => handleSend(chip)} type="button">
                {chip}
              </L>
            ))}
          </L>

          <L as="form"
            className="chatbot-input-form"
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
          >
            <L as="input"
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder={
                mode === 'org_support'
                  ? 'Ask about orders, warranty, tickets...'
                  : 'Ask about solar sizing, rooftop, loads...'
              }
            />
            <L as="button" type="submit" disabled={loading || !inputMessage.trim()} className="primary-button chat-send-btn">
              Send
            </L>
          </L>
        </L>
      )}
    </L>
  );
}

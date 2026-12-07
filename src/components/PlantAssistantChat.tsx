import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  Bot,
  MessageSquare,
  Mic,
  MicOff,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { askPlantAssistant } from '../services/plantAiService';
import { ChatMessage, UserPlant } from '../types/plant';

const SUGGESTED_PROMPTS = [
  'Why are my plant leaves turning yellow?',
  'How often should I water my plant?',
  'What is the best sunlight for my plant?',
  'How can I treat fungal infections?',
];

function renderInlineMarkdown(text: string) {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong
          key={index}
          className="font-semibold text-[#0E3B28] dark:text-emerald-200"
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

function formatAssistantReply(content: string) {
  const lines = content.split('\n');

  return lines.map((rawLine, idx) => {
    const line = rawLine.trim();

    if (!line) {
      return <div key={idx} className="h-2" />;
    }

    if (line.startsWith('### ') || line.startsWith('## ')) {
      const headingText = line.replace(/^#{2,3}\s+/, '');
      return (
        <h4
          key={idx}
          className="mt-2.5 mb-1 border-b border-[#DCE6DE] pb-0.5 text-xs font-bold tracking-wide text-[#134E36] uppercase dark:border-[#284134] dark:text-emerald-300"
        >
          {renderInlineMarkdown(headingText)}
        </h4>
      );
    }

    if (/^[-*•]\s+/.test(line)) {
      const bulletText = line.replace(/^[-*•]\s+/, '');
      return (
        <div key={idx} className="my-1 flex items-start gap-2 pl-1">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1F7A4C] dark:bg-emerald-400" />
          <div className="min-w-0 flex-1">{renderInlineMarkdown(bulletText)}</div>
        </div>
      );
    }

    const numberedMatch = line.match(/^(\d+\.)\s+(.*)$/);
    if (numberedMatch) {
      return (
        <div key={idx} className="my-1 flex items-start gap-2 pl-1">
          <span className="shrink-0 font-semibold text-[#1F7A4C] dark:text-emerald-400">
            {numberedMatch[1]}
          </span>
          <div className="min-w-0 flex-1">{renderInlineMarkdown(numberedMatch[2])}</div>
        </div>
      );
    }

    return (
      <p key={idx} className="my-1 leading-relaxed">
        {renderInlineMarkdown(line)}
      </p>
    );
  });
}

interface PlantAssistantChatProps {
  messages: ChatMessage[];
  plants: UserPlant[];
  onUpdateMessages: (next: ChatMessage[]) => void;
  onNotify: (title: string, message?: string) => void;
}

export function PlantAssistantChat({
  messages,
  plants,
  onUpdateMessages,
  onNotify,
}: PlantAssistantChatProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [open, messages, isTyping]);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isTyping) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages, userMsg];
    onUpdateMessages(nextHistory);
    setInput('');
    setIsTyping(true);

    try {
      const collectionSummary = plants
        .slice(0, 8)
        .map((p) => `${p.name} (${p.species}, ${p.healthStatus}, water every ${p.wateringIntervalDays}d)`)
        .join('; ');
      const replyText = await askPlantAssistant(trimmed, nextHistory, collectionSummary);
      const assistantMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        content: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isDemo: false,
      };
      onUpdateMessages([...nextHistory, assistantMsg]);
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : 'Unable to reach the botanical assistant.';
      const errorAssistantMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        content: `Error: ${errMsg}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isDemo: false,
      };
      onUpdateMessages([...nextHistory, errorAssistantMsg]);
      onNotify('Assistant error', errMsg);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  const handleVoiceToggle = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setListening((prev) => !prev);
      if (!listening) {
        setInput('Why are my plant leaves turning yellow?');
        onNotify('Voice input demo', 'Browser SpeechRecognition unavailable — inserted sample voice prompt.');
      }
      return;
    }

    try {
      interface RecognitionInstance {
        lang: string;
        interimResults: boolean;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      }
      const recognition = new SpeechRec() as RecognitionInstance;
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      setListening(true);
      recognition.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript || '';
        if (transcript) {
          setInput(transcript);
        }
      };
      recognition.onerror = () => {
        setListening(false);
        onNotify('Voice input unavailable', 'Please type your question directly.');
      };
      recognition.onend = () => setListening(false);
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  const handleClear = () => {
    onUpdateMessages([
      {
        id: 'welcome-reset',
        role: 'assistant',
        content:
          'Chat cleared. Ask any care question about watering, lighting, repotting, or leaf symptoms. (Demo Assistant Mode)',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isDemo: true,
      },
    ]);
    onNotify('Chat history cleared');
  };

  return (
    <>
      {/* Floating Assistant Toggle Button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open AI Plant Assistant"
          className="fixed right-4 bottom-4 z-40 flex h-12 items-center gap-2.5 rounded-full bg-[#133C2B] px-5 text-sm font-semibold text-white shadow-xl transition-transform duration-150 hover:scale-[1.02] hover:bg-[#1A4E38] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F7A4C] sm:right-6 sm:bottom-6 dark:bg-[#1F7A4C] dark:hover:bg-[#25915B]"
        >
          <MessageSquare className="h-4 w-4" />
          <span className="whitespace-nowrap">Plant Assistant</span>
        </button>
      )}

      {/* Assistant Chat Panel */}
      {open && (
        <section
          aria-label="AI Plant Assistant Chatbot"
          className="fixed right-3 bottom-3 z-50 flex h-[min(560px,calc(100vh-24px))] w-[min(410px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-[#CED9CE] bg-white shadow-2xl sm:right-6 sm:bottom-6 dark:border-[#1E3F2C] dark:bg-[#091F13]/92 dark:backdrop-blur-md"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#E3EAE3] bg-[#F3F7F4] px-4 py-3 dark:border-[#1E2F26] dark:bg-[#15231C]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#133C2B] text-white dark:bg-[#1F7A4C]">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-sans text-sm font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Botanical Assistant
                </h2>
                <p className="text-[11px] text-[#54685C] dark:text-[#96ACA0]">
                  Live Gemini AI · Collection-aware
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClear}
                title="Clear chat history"
                aria-label="Clear chat history"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#54685C] transition-colors hover:bg-[#E4ECE5] hover:text-[#111E17] dark:text-[#96ACA0] dark:hover:bg-[#1F3128] dark:hover:text-white"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#54685C] transition-colors hover:bg-[#E4ECE5] hover:text-[#111E17] dark:text-[#96ACA0] dark:hover:bg-[#1F3128] dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      isUser
                        ? 'rounded-br-sm bg-[#133C2B] text-white dark:bg-[#1F7A4C]'
                        : 'rounded-bl-sm border border-[#E3EAE3] bg-[#F6F8F6] text-[#111E17] dark:border-[#23362C] dark:bg-[#17261E] dark:text-[#E5EDE7]'
                    }`}
                  >
                    {isUser ? (
                      msg.content
                    ) : (
                      <div className="space-y-0.5">{formatAssistantReply(msg.content)}</div>
                    )}
                  </div>
                  <span className="font-mono-data mt-1 px-1 text-[10px] text-[#6A7F72] dark:text-[#849A8E]">
                    {isUser ? 'You' : msg.isDemo ? 'Demo Assistant' : 'Botanical AI'} · {msg.timestamp}
                  </span>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex items-start">
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-[#E3EAE3] bg-[#F6F8F6] px-4 py-3 dark:border-[#23362C] dark:bg-[#17261E]">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#1F7A4C] [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#1F7A4C] [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#1F7A4C]" />
                </div>
              </div>
            )}
          </div>

          {/* Quick Suggested Prompts */}
          <div className="border-t border-[#E9EFEA] bg-[#FAFBF9] px-3 py-2 dark:border-[#1E2F26] dark:bg-[#0E1813]">
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {SUGGESTED_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendPrompt(q)}
                  className="shrink-0 whitespace-nowrap rounded-lg border border-[#D4DFD5] bg-white px-2.5 py-1 text-xs font-medium text-[#2A4939] transition-colors hover:border-[#1F7A4C] hover:bg-[#EDF4EE] dark:border-[#25382E] dark:bg-[#14221B] dark:text-[#C0D5C8] dark:hover:border-[#34D399]"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[#E3EAE3] bg-white p-3 dark:border-[#1E2F26] dark:bg-[#111C16]"
          >
            <button
              type="button"
              onClick={handleVoiceToggle}
              aria-label={listening ? 'Stop voice input' : 'Start voice input'}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                listening
                  ? 'border-[#DC2626] bg-[#FEE2E2] text-[#B91C1C] dark:border-[#F87171] dark:bg-[#451818] dark:text-[#FCA5A5]'
                  : 'border-[#D4DFD5] bg-[#F7F9F7] text-[#4C6155] hover:text-[#111E17] dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#96ACA0]'
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about watering, light, or spots..."
              className="h-10 min-w-0 flex-1 rounded-xl border border-[#D4DFD5] bg-[#FAFBF9] px-3 text-sm text-[#111E17] placeholder:text-[#788D80] focus:border-[#1F7A4C] focus:outline-none dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE] dark:placeholder:text-[#758C7F]"
            />

            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#133C2B] text-white transition-colors hover:bg-[#1B513A] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#1F7A4C] dark:hover:bg-[#25915B]"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
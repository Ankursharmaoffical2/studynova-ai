import React, { useState, useRef, useEffect } from 'react';
import { 
  Sparkles, 
  FileText, 
  AlignLeft, 
  CheckSquare, 
  Layers, 
  Code, 
  PenTool, 
  Calendar, 
  HelpCircle, 
  BookOpen, 
  Languages, 
  GitFork, 
  RotateCw,
  Copy, 
  Check, 
  Download, 
  Crosshair, 
  RotateCcw,
  Save,
  ArrowRight
} from 'lucide-react';
import { aiService } from '../lib/ai';
import { db } from '../lib/db';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { soundEngine } from '../lib/audio';
import katex from 'katex';
import { PageHeader } from '../components/PageHeader';

export const AIToolsView: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeToolId, setActiveToolId] = useState<string>('notes');
  const [loading, setLoading] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  // Common inputs and outputs
  const [toolInput, setToolInput] = useState<string>('');
  const [secondaryInput, setSecondaryInput] = useState<string>('');
  const [toolOutput, setToolOutput] = useState<string | null>(null);

  // Mind map Canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mindMapData, setMindMapData] = useState<any>({
    id: 'root',
    label: 'Computer Science & AI',
    children: [
      { id: '1', label: 'Data Structures', children: [{ id: '11', label: 'Balanced Trees' }, { id: '12', label: 'Graph Algorithms' }] },
      { id: '2', label: 'Machine Learning', children: [{ id: '21', label: 'Neural Networks' }, { id: '22', label: 'Loss Optimization' }] },
      { id: '3', label: 'Computer Systems', children: [{ id: '31', label: 'Operating Systems' }, { id: '32', label: 'Computer Networks' }] },
    ],
  });
  const [pan, setPan] = useState({ x: 180, y: 200 });
  const [zoom, setZoom] = useState(1.0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const toolsList = [
    { id: 'notes', name: 'AI Notes Generator', icon: FileText, desc: 'Generate organized notes from any chapter topic' },
    { id: 'summarizer', name: 'AI Summarizer', icon: AlignLeft, desc: 'Condense long academic texts into high-yield summaries' },
    { id: 'quiz', name: 'AI Quiz Generator', icon: CheckSquare, desc: 'Generate fresh MCQs with answers and explanations' },
    { id: 'flashcards', name: 'AI Flashcard Generator', icon: Layers, desc: 'Create question-answer flashcard decks' },
    { id: 'code', name: 'AI Code Assistant', icon: Code, desc: 'Debug, explain, optimize, and generate code with Big-O' },
    { id: 'exam', name: 'AI Exam Answer Generator', icon: PenTool, desc: 'Generate university-scoring answers with word limits' },
    { id: 'planner', name: 'AI Study Planner', icon: Calendar, desc: 'Generate personalized study schedules for exam dates' },
    { id: 'doubt', name: 'AI Doubt Solver', icon: HelpCircle, desc: 'Solve homework questions with step-by-step logic' },
    { id: 'topic', name: 'AI Topic Explainer', icon: BookOpen, desc: 'Explain any concept at beginner, intermediate or advanced level' },
    { id: 'english', name: 'AI English Assistant', icon: Languages, desc: 'Correct grammar, enhance vocabulary and style' },
    { id: 'mindmap', name: 'AI Mind Map Generator', icon: GitFork, desc: 'Organize complex topics into visual concept graphs' },
    { id: 'revision', name: 'AI Revision Generator', icon: RotateCw, desc: 'Generate high-yield revision materials for weak areas' },
  ];

  // Set default placeholder when active tool changes
  useEffect(() => {
    setToolOutput(null);
    setCopied(false);
    if (activeToolId === 'notes') {
      setToolInput('Graph Algorithms & Dijkstra Shortest Path');
    } else if (activeToolId === 'summarizer') {
      setToolInput('The relational model represents data as relations (tables), where each relation has attributes (columns) and tuples (rows). Primary keys enforce entity integrity, while foreign keys establish referential integrity between tables.');
    } else if (activeToolId === 'quiz') {
      setToolInput('Operating Systems Deadlocks & Banker Algorithm');
    } else if (activeToolId === 'flashcards') {
      setToolInput('Computer Networks OSI 7 Layer Architecture');
    } else if (activeToolId === 'code') {
      setToolInput('def merge_sort(arr):\n    if len(arr) <= 1: return arr\n    mid = len(arr) // 2\n    left = merge_sort(arr[:mid])\n    right = merge_sort(arr[mid:])\n    # merge logic\n    return arr');
      setSecondaryInput('python');
    } else if (activeToolId === 'exam') {
      setToolInput('Explain the ACID properties in DBMS with real-world banking transaction examples.');
      setSecondaryInput('10'); // marks
    } else if (activeToolId === 'planner') {
      setToolInput('Data Structures, Operating Systems, Database Management');
      setSecondaryInput('4'); // hours/day
    } else if (activeToolId === 'doubt') {
      setToolInput('Evaluate the limit: lim_{x -> 0} (sin 3x) / x');
    } else if (activeToolId === 'topic') {
      setToolInput('Schrödinger Wave Equation in Quantum Mechanics');
      setSecondaryInput('Undergraduate');
    } else if (activeToolId === 'english') {
      setToolInput('The research was conducted by us to see if the chemical reacting with the other element.');
    } else if (activeToolId === 'mindmap') {
      setToolInput('Full Stack Web Development');
    } else if (activeToolId === 'revision') {
      setToolInput('Compiler Design: Lexical Analysis & LR Parsers');
    }
  }, [activeToolId]);

  // Execute AI action based on selected tool
  const handleExecuteTool = async () => {
    if (!toolInput.trim()) return;
    setLoading(true);
    soundEngine.playClick();

    try {
      if (activeToolId === 'notes') {
        const res = await aiService.generateNotes({ topic: toolInput });
        setToolOutput(res);
      } else if (activeToolId === 'summarizer') {
        const res = await aiService.summarize(toolInput);
        setToolOutput(res);
      } else if (activeToolId === 'quiz') {
        const questions = await aiService.generateQuiz({ topic: toolInput, count: 5 });
        const formatted = questions.map((q: any, i: number) => 
          `**Q${i + 1}: ${q.question}**\n${q.options.map((opt: string, idx: number) => `  ${String.fromCharCode(65 + idx)}. ${opt}`).join('\n')}\n*Correct Answer:* ${String.fromCharCode(65 + q.correct_index)}\n*Explanation:* ${q.explanation}\n`
        ).join('\n---\n\n');
        setToolOutput(formatted);
      } else if (activeToolId === 'flashcards') {
        const cards = await aiService.generateFlashcards(toolInput, 5);
        const formatted = cards.map((c: any, i: number) => 
          `**Card ${i + 1}:**\n- **Q:** ${c.question}\n- **A:** ${c.answer}\n- **Hint:** ${c.hint || 'N/A'}\n`
        ).join('\n');
        setToolOutput(formatted);
      } else if (activeToolId === 'code') {
        const res = await aiService.codeAssistant(toolInput, secondaryInput || 'python', 'analyze');
        setToolOutput(res);
      } else if (activeToolId === 'exam') {
        const res = await aiService.generateExamAnswer(toolInput, parseInt(secondaryInput) || 10, 300);
        setToolOutput(res);
      } else if (activeToolId === 'planner') {
        const subjects = toolInput.split(',').map(s => s.trim());
        const res = await aiService.generatePlanner(subjects, [], parseFloat(secondaryInput) || 4);
        setToolOutput(res);
      } else if (activeToolId === 'doubt') {
        const res = await aiService.chat({
          messages: [{ role: 'user', content: `Solve this academic question step by step with proof and LaTeX math: "${toolInput}"` }],
          mode: 'step-by-step'
        });
        setToolOutput(res);
      } else if (activeToolId === 'topic') {
        const res = await aiService.chat({
          messages: [{ role: 'user', content: `Explain "${toolInput}" comprehensively for a ${secondaryInput || 'Undergraduate'} student. Include definition, working mechanism, and 2 examples.` }],
          mode: 'detailed'
        });
        setToolOutput(res);
      } else if (activeToolId === 'english') {
        const res = await aiService.englishGym('grammar', toolInput);
        setToolOutput(res);
      } else if (activeToolId === 'mindmap') {
        // Call real AI mind map generator endpoint
        const tree = await aiService.generateMindMap(toolInput);
        if (tree && tree.label) {
          setMindMapData(tree);
          setToolOutput(`Live AI Concept Map generated for: "${toolInput}". Interactive Canvas updated below with real conceptual hierarchy.`);
        } else {
          throw new Error('Could not parse AI concept tree.');
        }
      } else if (activeToolId === 'revision') {
        const res = await aiService.chat({
          messages: [{ role: 'user', content: `Generate a high-yield quick revision sheet for "${toolInput}". Include: 5 formulas, 3 key definitions, and 3 frequent exam traps.` }],
          mode: 'exam'
        });
        setToolOutput(res);
      }

      soundEngine.playSuccessChime();
    } catch (err: any) {
      showToast(err.message || 'Tool execution encountered an error.', 'error');
      setToolOutput(`⚠️ Real AI Execution Notice:\n\n${err.message || 'Failed to generate response. Please ensure your AI API Key is configured in AI Engine settings.'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyOutput = () => {
    if (!toolOutput) return;
    navigator.clipboard.writeText(toolOutput);
    setCopied(true);
    showToast('Output copied to clipboard!', 'info');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveToNotes = async () => {
    if (!toolOutput || !user) {
      showToast('Please sign in to save output as a note.', 'warning');
      return;
    }
    const currentTool = toolsList.find(t => t.id === activeToolId);
    await db.saveNote({
      user_id: user.id,
      title: `${currentTool?.name || 'AI'}: ${toolInput.slice(0, 30)}`,
      subject: 'AI Tools',
      content: toolOutput,
      tags: ['AI Tool', currentTool?.id || 'tool']
    });
    soundEngine.playSuccessChime();
    showToast('Saved to My Notes!', 'success');
  };

  // Mind map Canvas drawing
  useEffect(() => {
    if (activeToolId !== 'mindmap' || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvas.parentElement?.clientWidth || 700;
    canvas.height = 360;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);

    const drawNode = (node: any, x: number, y: number, depth: number) => {
      const width = depth === 0 ? 170 : 140;
      const height = 36;

      if (node.children) {
        node.children.forEach((child: any, idx: number) => {
          const childX = x + 200;
          const totalChildHeight = node.children.length * 56;
          const childY = y - totalChildHeight / 2 + idx * 56 + 28;

          ctx.beginPath();
          ctx.moveTo(x + width / 2, y);
          ctx.bezierCurveTo(x + width / 2 + 40, y, childX - width / 2 - 40, childY, childX - width / 2, childY);
          ctx.strokeStyle = '#8B7CF6';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          drawNode(child, childX, childY, depth + 1);
        });
      }

      ctx.beginPath();
      ctx.roundRect(x - width / 2, y - height / 2, width, height, 8);
      ctx.fillStyle = depth === 0 ? '#7C5CFC' : '#F3F0FF';
      ctx.fill();
      ctx.strokeStyle = depth === 0 ? '#6353E0' : '#8B7CF6';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = depth === 0 ? '#FFFFFF' : '#111827';
      ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(node.label, x, y);
    };

    drawNode(mindMapData, 0, 0, 0);
    ctx.restore();
  }, [activeToolId, mindMapData, pan, zoom]);

  const exportMindMapPNG = () => {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.download = `StudyNova-MindMap-${Date.now()}.png`;
    a.href = url;
    a.click();
    showToast('Mind Map exported as PNG!', 'success');
  };

  const currentTool = toolsList.find(t => t.id === activeToolId);
  const CurrentIcon = currentTool?.icon || Sparkles;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Unified Studio Header */}
      <PageHeader
        eyebrow="12 Live LLM Tools"
        title="AI Tools"
        highlight="Center"
        subtitle="Generate notes, summarize text, debug code, build mind maps, and draft exam-ready answers with your connected AI model."
        icon={Sparkles}
        accentClass="from-[#7C5CFC] via-[#8B7CF6] to-[#38BDF8]"
      />

      {/* 12 Tools Directory Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {toolsList.map((t) => {
          const Icon = t.icon;
          const isActive = activeToolId === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveToolId(t.id)}
              className={`p-3.5 rounded-2xl border text-left transition-all duration-200 hover:-translate-y-0.5 ${
                isActive
                  ? 'bg-[#F3F0FF] dark:bg-[rgba(124,92,252,0.2)] border-[#7C5CFC] shadow-md shadow-[#7C5CFC]/15'
                  : 'bg-white dark:bg-[#0D1328]/70 border-[#7C5CFC]/15 dark:border-white/[0.08] hover:border-[#7C5CFC]/45 hover:shadow-sm'
              }`}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${
                isActive ? 'bg-[#7C5CFC] text-white' : 'bg-white/60 dark:bg-white/[0.04] text-[#7C5CFC]'
              }`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className={`text-xs font-bold truncate ${isActive ? 'text-[#7C5CFC] dark:text-[#A594FD]' : 'text-[#111827] dark:text-[#F3F5FA]'}`}>
                {t.name}
              </div>
              <div className="text-[10px] text-[#64748B] dark:text-[#8D98B2] line-clamp-2 mt-0.5">
                {t.desc}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Tool Interactive Workspace Card */}
      <div className="nova-card p-6 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-[#7C5CFC]/15 dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#7C5CFC] text-white flex items-center justify-center shadow-sm">
              <CurrentIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#111827] dark:text-[#F3F5FA]">{currentTool?.name}</h3>
              <p className="text-[11px] text-[#64748B] dark:text-[#8D98B2]">{currentTool?.desc}</p>
            </div>
          </div>
        </div>

        {/* Input Controls */}
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">
              {activeToolId === 'code' ? 'Code to Analyze / Debug' : activeToolId === 'summarizer' ? 'Text to Summarize' : 'Topic / Problem Prompt'}
            </label>
            {activeToolId === 'code' || activeToolId === 'summarizer' ? (
              <textarea
                rows={5}
                value={toolInput}
                onChange={(e) => setToolInput(e.target.value)}
                className="nova-input w-full p-3 text-xs font-mono"
              />
            ) : (
              <input
                type="text"
                value={toolInput}
                onChange={(e) => setToolInput(e.target.value)}
                className="nova-input w-full px-3.5 py-2.5 text-xs"
              />
            )}
          </div>

          {/* Secondary parameter if needed */}
          {(activeToolId === 'code' || activeToolId === 'exam' || activeToolId === 'planner' || activeToolId === 'topic') && (
            <div className="w-full sm:w-1/2">
              <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1">
                {activeToolId === 'code' ? 'Programming Language' : activeToolId === 'exam' ? 'Exam Marks Target' : activeToolId === 'planner' ? 'Available Hours/Day' : 'Target Academic Level'}
              </label>
              <input
                type="text"
                value={secondaryInput}
                onChange={(e) => setSecondaryInput(e.target.value)}
                className="nova-input w-full px-3 py-2 text-xs"
              />
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              onClick={handleExecuteTool}
              disabled={loading || !toolInput.trim()}
              className="nova-btn-primary px-5 py-2.5 text-xs font-semibold gap-1.5 shadow-sm disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{loading ? 'Synthesizing with AI...' : 'Generate with AI'}</span>
            </button>
          </div>
        </div>

        {/* Mind Map Canvas (if active tool is Mind Map) */}
        {activeToolId === 'mindmap' && (
          <div className="space-y-3 pt-2 border-t border-[#7C5CFC]/15 dark:border-white/[0.08]">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#64748B] dark:text-[#8D98B2]">Canvas Graph: Click & drag to pan • Scroll to zoom</span>
              <div className="flex gap-2">
                <button
                  onClick={exportMindMapPNG}
                  className="nova-btn-secondary px-3 py-1 text-xs gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> PNG
                </button>
                <button
                  onClick={() => { setPan({ x: 180, y: 200 }); setZoom(1.0); }}
                  className="p-1.5 rounded-lg border border-[#7C5CFC]/15 dark:border-white/[0.08] text-[#64748B] hover:text-[#111827]"
                  title="Reset Position"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div
              onMouseDown={(e) => {
                setIsDragging(true);
                setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
              }}
              onMouseMove={(e) => {
                if (!isDragging) return;
                setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
              }}
              onMouseUp={() => setIsDragging(false)}
              onWheel={(e) => {
                e.preventDefault();
                const factor = e.deltaY < 0 ? 1.1 : 0.9;
                setZoom(Math.max(0.4, Math.min(2.5, zoom * factor)));
              }}
              className="w-full h-80 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-[#7C5CFC]/15 dark:border-white/[0.08] overflow-hidden cursor-grab active:cursor-grabbing relative"
            >
              <canvas ref={canvasRef} className="w-full h-full" />
            </div>
          </div>
        )}

        {/* AI Output Box */}
        {toolOutput && (
          <div className="space-y-3 pt-3 border-t border-[#7C5CFC]/15 dark:border-white/[0.08]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#111827] dark:text-[#F3F5FA] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#7C5CFC]" />
                <span>AI Generated Output</span>
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyOutput}
                  className="nova-btn-secondary px-3 py-1.5 text-xs font-semibold gap-1"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#22C55E]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>

                <button
                  onClick={handleSaveToNotes}
                  className="nova-btn-secondary px-3 py-1.5 text-xs font-semibold gap-1"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save to Notes</span>
                </button>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-[#7C5CFC]/15 dark:border-white/[0.08] text-xs sm:text-sm text-[#111827] dark:text-[#F3F5FA] leading-relaxed whitespace-pre-wrap font-sans">
              {toolOutput}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

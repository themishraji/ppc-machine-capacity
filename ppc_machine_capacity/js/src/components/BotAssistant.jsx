import React, { useState, useEffect } from "react";
import "./BotAssistant.css";

const BotAssistant = ({ summary, schedule }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { sender: "bot", text: "Hi! I'm your capacity assistant 🤖" },
  ]);
  const [input, setInput] = useState("");
  const [pendingInput, setPendingInput] = useState(null);

  const suggestedQuestions = [
    "How to see tabular data",
    "How to filter by plant",
    "Explain utilization",
    "Who has most scheduled quantity?",
    "Which operation has highest load?",
  ];

  useEffect(() => {
    if (pendingInput) {
      setInput(pendingInput);
      handleSend(pendingInput);
      setPendingInput(null);
    }
  }, [pendingInput]);

  const handleSend = (customInput) => {
    const value = customInput !== undefined ? customInput : input;
    const trimmed = value.trim().toLowerCase();
    if (!trimmed) return;

    const userMessage = { sender: "user", text: value };
    let botReply = {
      sender: "bot",
      text:
        "🤔 I didn't understand that. Try asking about utilization, schedule, or filters.",
    };

    if (trimmed.includes("highest load") || trimmed.includes("top utilization")) {
      if (summary && summary.length > 0) {
        const top = summary.reduce((prev, curr) =>
          curr.util > prev.util ? curr : prev
        );
        botReply = {
          sender: "bot",
          text: `🔝 '${top.machine_operation}' has the highest load with ${top.util}% utilization.`,
        };
      } else {
        botReply = { sender: "bot", text: "⚠️ No summary data available right now." };
      }
    } else if (
      trimmed.includes("most scheduled") ||
      trimmed.includes("top quantity") ||
      trimmed.includes("most schedule")
    ) {
      if (schedule && schedule.length > 0) {
        const top = schedule.reduce((prev, curr) =>
          (curr.schedule_qty || 0) > (prev.schedule_qty || 0) ? curr : prev
        );
        botReply = {
          sender: "bot",
          text: `📦 Work center '${top.work_center}' has the most scheduled quantity: ${top.schedule_qty} units.`,
        };
      } else {
        botReply = { sender: "bot", text: "⚠️ No schedule data available right now." };
      }
    } else if (
      trimmed.includes("explain utilization") ||
      trimmed.includes("what is utilization")
    ) {
      botReply = {
        sender: "bot",
        text:
          "🧠 Utilization = (Used Hours ÷ Available Hours) × 100.\nIt shows how much of a machine's capacity is being used.",
      };
    } else if (
      trimmed.includes("how to filter") ||
      trimmed.includes("plant filter")
    ) {
      botReply = {
        sender: "bot",
        text: "📍 Use the 'Filter by Plant' dropdown above the graph to view data specific to a plant.",
      };
      if (window?.highlightPlantFilter) window.highlightPlantFilter();
    } else if (
      trimmed === "how to see tabular data" ||
      trimmed.includes("see table") ||
      trimmed.includes("table view")
    ) {
      botReply = {
        sender: "bot",
        text: "📄 To view tabular data, click the **Table** tab above the chart.",
      };
      if (window?.highlightTableTab) window.highlightTableTab();
    } else {
      botReply = {
        sender: "bot",
        text:
          "💡 Try asking:\n• Which operation has highest load?\n• Who has most scheduled quantity?\n• Explain utilization\n• How to filter by plant\n• How to see tabular data",
      };
    }

    setMessages((prev) => [...prev, userMessage, botReply]);
    setInput("");
  };

  return (
    <div className="bot-container">
      {isOpen && (
        <div className="bot-window">
          <div className="bot-header">
            <span>Assistant 🤖</span>
            <button onClick={() => setIsOpen(false)}>×</button>
          </div>

          <div className="suggested-questions">
            {suggestedQuestions.map((question, idx) => (
              <button
                key={idx}
                className="question-button"
                onClick={() => setPendingInput(question)}
              >
                {question}
              </button>
            ))}
          </div>

          <div className="bot-messages">
            {messages.map((msg, idx) => (
              <div key={idx} className={`msg ${msg.sender}`}>
                {msg.text}
              </div>
            ))}
          </div>

          <div className="bot-input">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              placeholder="Ask me something..."
            />
            <button onClick={() => handleSend()}>Send</button>
          </div>
        </div>
      )}

      <button className="bot-toggle" onClick={() => setIsOpen(!isOpen)}>
        💬
      </button>
    </div>
  );
};

export default BotAssistant;

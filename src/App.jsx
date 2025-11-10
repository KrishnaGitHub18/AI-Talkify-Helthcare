import { useState, useRef } from "react";
import axios from "axios";
import { Spin } from 'antd';

function App() {
  const [interimText, setInterimText] = useState("");
  const [finalisedText, setFinalisedText] = useState("");
  const [history, setHistory] = useState([]);
  const [responseText, setResponseText] = useState("");
  const [listening, setListening] = useState(false);
  const [loader, setLoader] = useState(false);
  const recognitionRef = useRef(null);

  const speakResponse = (text) => {
    if (!window.speechSynthesis) {
      alert("Text-to-Speech not supported in this browser");
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.2; 
    utterance.pitch = 1; 
    utterance.volume = 1;
    utterance.lang = "en-US";
    window.speechSynthesis.speak(utterance);
  };

  function cleanForSpeech(text) {
    if (!text) return "";

    return text
      .replace(/\*/g, "")
      .replace(/[()]/g, "")
      .replace(/\s{2,}/g, " ")
      .replace(/(\.|:)\s*/g, ". ")
      .trim();
  }


  const handleToggle = async () => {
    if (!("webkitSpeechRecognition" in window)) {
      alert("Speech Recognition not supported in this browser");
      return;
    }

    if (!recognitionRef.current) {
      const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();

      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      recognition.onresult = (event) => {
        let interim = "";
        let finalised = "";

        for (let i = 0; i < event.results.length; ++i) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) finalised = transcript;
          else interim += transcript;
        }

        setInterimText(interim);
        if (finalised) {
          setFinalisedText(finalised);
          setHistory((prev) => [finalised, ...prev]);
        }
      };

      recognition.onerror = (e) => console.error("Recognition error:", e);
      recognition.onend = () => {
        if (listening) recognition.start();
      };

      recognitionRef.current = recognition;
    }

    if (listening) {
      recognitionRef.current.stop();
      setListening(false);
      // alert("Mic off");

      setLoader(true);


      console.log(finalisedText)
      console.log(interimText)

      if (interimText.length) {
        try {
          const question = interimText + " answer in short"
          const res = await axios.post(
            "https://gemini-api-87l2.onrender.com/api/testapi",
            {
              que: question,
              type: "healthcare", 
            }
          );
          console.log("Gemini Response:", res.data);
          setResponseText(res.data || "No response from model");

          if (res.status == 200){
            speakResponse(cleanForSpeech(res.data));
          }

        } catch (err) {
          console.error(err);
          alert('Error generating response!');
          setResponseText("Error communicating with API");
        }
      }

      setLoader(false);
    } else {
      recognitionRef.current.start();
      setListening(true);
      // alert("Mic on");
      setResponseText("");
    }
  };

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        width: "100vw",
        flexDirection: "column",
        backgroundColor: "#121212",
        color: "white",
      }}
    >
      <div
        style={{
          backgroundColor: listening ? "red" : "#007bff",
          color: "white",
          padding: "15px 30px",
          borderRadius: "8px",
          cursor: "pointer",
          fontSize: "20px",
          fontWeight: "bold",
          boxShadow: "0 4px 10px rgba(0,0,0,0.2)",
          transition: "all 0.2s ease-in-out",
        }}
        onClick={handleToggle}
      >
        {listening ? "Listening..." : "Click to Talk"}
      </div>

      <div style={{ marginTop: "20px", fontSize: "18px", minHeight: "24px" }}>
        🎙️ {interimText || finalisedText}
      </div>

      {responseText && (
        <div
          style={{
            marginTop: "30px",
            background: "#1e1e1e",
            padding: "15px",
            borderRadius: "8px",
            width: "60%",
            textAlign: "left",
          }}
        >
          <h3>Gemini Response</h3>
          <p>{responseText}</p>
        </div>
      )}

      <div style={{ marginTop: "30px", width: "60%", textAlign: "left" }}>
        <h3>History</h3>
        {history.map((text, i) => (
          <p key={i} style={{ background: "#333", padding: "8px", borderRadius: "6px" }}>
            {text}
          </p>
        ))}
      </div>

      {loader && (
        <div style={{
          position: "fixed",       
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          backgroundColor: "rgba(0, 0, 0, 0.5)", 
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          zIndex: 9999,      
        }}>
          <div style={{
            padding: "20px",
            borderRadius: "10px",
            boxShadow: "0 0 10px rgba(0,0,0,0.3)",
          }}>
            <Spin size="large"/> 
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

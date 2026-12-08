import { useEffect,useState } from "react";
import { socket } from "./socket";

function App() {
  const [message, setMessage] = useState("");
const[messages, setMessages]=useState([]);
  useEffect(() => {
    socket.on("connect", () => {
      console.log("Connected to server:", socket.id);
    });

socket.on("chat",(msg) =>{
  setMessages((prev)=>[...prev,msg]);
});
    return () => {
      socket.off("connect");
      socket.off("chat");
    };
  }, []);
  const sendMessage = () => {
    socket.emit("chat", message);
    setMessage("");
  };
    return (
    <div>
      <h1>Skribbl Clone</h1>
      <input
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />
            <button onClick={sendMessage}>Send</button>
            {messages.map((m,i)=> (
<p key={i}>{m}</p>
            ))}
    </div>
  );
}

export default App; 
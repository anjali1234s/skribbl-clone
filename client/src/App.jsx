import { useEffect,useState } from "react";
import { socket } from "./socket";

function App() {
  const [message, setMessage] = useState("");
const[messages, setMessages]=useState([]);
const [name,setName]= useState("");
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
    if(!name.trim()||!message.trim()) return;
    socket.emit("chat", {name:name,text:message});
    setMessage("");
  };
    return (
    <div>
      <h1>Skribbl Clone</h1>
      <input
      placeholder="Your Name"
      value={name}
      onChange={(e)=> setName(e.target.value)}
      />
      <input
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={(e)=>e.key==="Enter"&& sendMessage()}
      />
            <button onClick={sendMessage}>Send</button>
            {messages.map((m,i)=> (
<p key={i}>{m.name}:{m.text}</p>
            ))}
    </div>
  );
}

export default App; 

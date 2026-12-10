import { useEffect,useState } from "react";
import { socket } from "./socket";

function App() {
  const [message, setMessage] = useState("");
const[messages, setMessages]=useState([]);
const [name,setName]= useState("");
const [roomCode,setRoomCode]=useState("");
const [players,setPlayers]=useState([]);
  useEffect(() => {
    socket.on("connect", () => {
      console.log("Connected to server:", socket.id);
    });

socket.on("chat",(msg) =>{
  setMessages((prev)=>[...prev,msg]);
});
socket.on("room_created",(code)=>{
  setRoomCode(code);
});
socket.on("player_list",(list)=>{      // <-- NEW (step 2)
      setPlayers(list);                    // <-- NEW (step 2)
    });   

    return () => {
      socket.off("connect");
      socket.off("chat");
      socket.off("room_created");
            socket.off("player_list");

    };
  }, []);
  const joinRoom=()=>{
    if(!roomCode.trim()||!name.trim()) return;
    socket.emit("join_room",{roomCode:roomCode,name:name});
  };

  const createRoom=()=> {
    if(!name.trim()) return;
    socket.emit("create_room",name);
  };

  const sendMessage = () => {
    if(!name.trim()||!message.trim()) return;
    socket.emit("chat", {name:name,text:message,roomCode:roomCode});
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
      placeholder="Room Code"
      value={roomCode}
      onChange={(e)=> setRoomCode(e.target.value)}
      />
      <button onClick={joinRoom}>Join</button>
      <button onClick={createRoom}>Create Room</button>
            <h3>Players in room</h3>
      {players.map((p)=>(
        <p key={p.id}>{p.name}</p>
      ))}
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

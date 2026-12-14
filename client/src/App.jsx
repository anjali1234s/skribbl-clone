import { useEffect,useState ,useRef} from "react";
import { socket } from "./socket";

function App() {
  const [message, setMessage] = useState("");
const[messages, setMessages]=useState([]);
const [name,setName]= useState("");
const [roomCode,setRoomCode]=useState("");
const [players,setPlayers]=useState([]);
const [joined,setJoined]=useState(false);
const [drawer,setDrawer]= useState(null);
const isDrawing=useRef(false);
const canvasRef= useRef(null);
const lastPoint=useRef(null);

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

socket.on("player_list",(list)=>{      
      setPlayers(list); 
      setJoined(true);                   
    });   

    socket.on("draw",(data)=>{
      drawLine(data.from,data.to);
    });

    socket.on("clear",()=>{
      wipeCanvas();
        });

        socket.on("turn_started",(data)=>{
          setDrawer(data);
        })

    return () => {
      socket.off("connect");
      socket.off("chat");
      socket.off("room_created");
      socket.off("player_list");
      socket.off("draw");
      socket.off("clear");
      socket.off("turn_started");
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

const startGame=()=>{
  socket.emit("start_game");
};

const nextTurn = () => {
  socket.emit("next_turn");
};

  const sendMessage = () => {
    if(!name.trim()||!message.trim()) return;
    socket.emit("chat", {name:name,text:message,roomCode:roomCode});
    setMessage("");
  };

  const drawLine=(from,to)=>{
    const ctx= canvasRef.current.getContext("2d");
    ctx.beginPath();
    ctx.moveTo(from.x,from.y);
    ctx.lineTo(to.x,to.y);
    ctx.stroke();
  }

  const canDraw= !drawer || drawer.drawerId === socket.id;

  const startDrawing = (e)=>{
    if(!canDraw) return;
    isDrawing.current= true;
    lastPoint.current={x: e.nativeEvent.offsetX , y: e.nativeEvent.offsetY };
    // const ctx=e.target.getContext("2d");
    // ctx.beginPath();
    // ctx.moveTo(e.nativeEvent.offsetX, e.nativeEvent.offsetY);
  };

  const draw = (e)=>{
    if(!isDrawing.current) return;
    const point={x:e.nativeEvent.offsetX,y:e.nativeEvent.offsetY};
    drawLine(lastPoint.current,point);
    socket.emit("draw",{from: lastPoint.current, to: point});
    lastPoint.current=point;
    // const ctx = e.target.getContext("2d");
    // ctx.lineTo(e.nativeEvent.offsetX, e.nativeEvent.offsetY);
    // ctx.stroke();
  };

  const stopDrawing = () =>{
    isDrawing.current=false;
  };

  const wipeCanvas=()=>{
     const canvas = canvasRef.current;
     const ctx= canvas.getContext("2d");
     ctx.clearRect(0,0,canvas.width, canvas.height);
  };

  const clearCanvas=()=>{
    // const canvas = canvasRef.current;
    // const ctx = canvas.getContext("2d");
    // ctx.clearRect(0,0,canvas.width, canvas.height);
    if (!canDraw) return;
    wipeCanvas();
    socket.emit("clear");
  };
    return (
    <div>
      <h1> Skribbl </h1>
      
      { joined ? (
<div>
  <h2>Room Code:{roomCode}</h2>
  <h3>PLAYERS in Room</h3>
  {players.map((p)=>(
    <p key={p.id}>{p.name}</p>
  ))}

<button onClick={startGame}>Start Game</button>

{drawer && drawer.drawerId === socket.id && (
  <button onClick={nextTurn}>Next Turn</button>
)}

{ drawer &&(
  <h3>
    {drawer.drawerId === socket.id
    ? "Your turn to DRAW !"
    : `${drawer.drawerName} is drawing` }

    
  </h3>
)
 }

  <canvas
   width={600}
   height={400}
   style={{background:"white",border:"4px solid teal",display:"block",margin:"0 auto" }}
   onMouseDown={startDrawing}
   onMouseMove={draw}
   onMouseUp={stopDrawing}
   onMouseLeave={stopDrawing}
   ref={canvasRef}

 />

<button onClick={clearCanvas}>Clear</button>
  <input
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={(e)=>e.key ==="Enter"&& sendMessage()}
      />
            <button onClick={sendMessage}>Send</button>
            {messages.map((m,i)=> (
<p key={i}>{m.name}:{m.text}</p>
            ))}

    </div>
      ): (
        <div>
      
      <input
      placeholder="Your Name"
      value={name}
      onChange={(e)=> setName(e.target.value)}
      />
      <input
      placeholder="Room Code"
      value={roomCode}
      onChange={(e)=> setRoomCode(e.target.value.toUpperCase())}
      />
      <button onClick={joinRoom}>Join</button>
      <button onClick={createRoom}>Create Room</button>
            </div>
      )}
     </div>
  );
}

export default App; 

import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";

const app = express();
app.use(cors());
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
  },
});
function generateRoomCode(){
  const letters="ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let code="";
  for(let i=0;i<4;i++){
    const position= Math.floor(Math.random()*letters.length);
    code = code + letters[position];
  }
  return code;
}

const rooms={};
const drawers = {};
const turns={};

function startTurn(roomCode){
  const players = rooms[roomCode];
  if(!players || players.length < 2) return;

  const drawer = players[turns[roomCode] % players.length];
  drawers[roomCode] = drawer.id;

  io.to(roomCode).emit("clear");
  io.to(roomCode).emit("turn_started", {
    drawerId: drawer.id,
    drawerName: drawer.name,
  });
}

function leaveCurrentRoom(socket){
  const oldCode= socket.roomCode;
  if(!oldCode) return;
   
  socket.leave(oldCode);
  rooms[oldCode]= rooms[oldCode].filter((p) => p.id !== socket.id);
  io.to(oldCode).emit("player_list", rooms[oldCode]);

  if(rooms[oldCode].length===0){
    delete rooms[oldCode];
  }
  socket.roomCode= null;
}

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("chat", (msg) => {
    console.log("Got message:", msg);
    io.to(msg.roomCode).emit("chat",msg);
  });

  socket.on("draw",(data)=>{
    const drawerId= drawers[socket.roomCode];
    if(drawerId && drawerId !==socket.id ) return;
    socket.to(socket.roomCode).emit("draw",data);
  });

  socket.on("clear",()=>{
    const drawerId= drawers[socket.roomCode];
    if (drawerId && drawerId !== socket.id)return;
    socket.to(socket.roomCode).emit("clear");
  });

//   socket.on("start_game",()=>{
//     const players = rooms[socket.roomCode];
//     if(!players||players.length<2)return;
    
//     const drawer =players[0];
//     drawers[socket.roomCode]=drawer.id;
// console.log("Drawer is: ", drawer.name);

// io.to(socket.roomCode).emit("turn_started", {
//   drawerId: drawer.id,
//   drawerName:drawer.name,
// });
//   });

socket.on("start_game", () => {
  turns[socket.roomCode] = 0;
  startTurn(socket.roomCode);
});

socket.on("next_turn", () => {
  if (drawers[socket.roomCode] !== socket.id) return;
  turns[socket.roomCode] += 1;
  startTurn(socket.roomCode);
});

    socket.on("join_room",(data)=>{
      leaveCurrentRoom(socket);
    socket.join(data.roomCode);
    socket.roomCode= data.roomCode;
    if(!rooms[data.roomCode]){
      rooms[data.roomCode] = [];
    }
    rooms[data.roomCode].push({id:socket.id, name:data.name});
           io.to(data.roomCode).emit("player_list", rooms[data.roomCode]);
    console.log(rooms);
  });

  socket.on("create_room",(name)=>{
    leaveCurrentRoom(socket);
    const roomCode= generateRoomCode();
    socket.join(roomCode);
    socket.roomCode= roomCode;
    rooms[roomCode] = [{id:socket.id, name:name}];
        io.to(roomCode).emit("player_list", rooms[roomCode]);
    console.log(rooms);
    socket.emit("room_created",roomCode);
  });

    socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
    for (const code in rooms) {
      rooms[code] = rooms[code].filter((p) => p.id !== socket.id);
      io.to(code).emit("player_list", rooms[code]);
      if (rooms[code].length === 0) {
        delete rooms[code];
      }
    }
  });
});

const PORT = 3001;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
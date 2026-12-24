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
const words=["apple","house","guitar","cat","sun","mountain","brush","heart","cube","bag","bottle","toothpaste","snake","rat","bomb","cloud","emoji","smile","pen","pencil","eraser","mic","lips","eyes","waist","belt","shirt","hand","hot","night"];
const chosenWords={};
const guessed = {};
const timers = {};
const TURN_SECONDS = 77; 


function getRandomWord(){
  const position= Math.floor(Math.random()*words.length);
  return words[position];
}

function getThreeWords(){
  const choices = [];
  while(choices.length < 3){
    const word = getRandomWord();
    if(!choices.includes(word)){
      choices.push(word);
    }
  }
  return choices;
}

function stopTimer(roomCode){
  clearInterval(timers[roomCode]);
  clearTimeout(timers[roomCode]);
  delete timers[roomCode];
}

function startTimer(roomCode){
  stopTimer(roomCode);
  let timeLeft = TURN_SECONDS;
  io.to(roomCode).emit("time_left", timeLeft);

  timers[roomCode] = setInterval(() => {
    timeLeft -= 1;
    io.to(roomCode).emit("time_left", timeLeft);

    if(timeLeft <= 0){
      endTurn(roomCode);
    }
  }, 1000);
}

function endTurn(roomCode, reason = "Time up!"){
  stopTimer(roomCode);

  io.to(roomCode).emit("chat", {
    name: "Game",
       text: `${reason} The word was ${chosenWords[roomCode]}`,
  });
  delete chosenWords[roomCode];   // late guesses get no points

  timers[roomCode] = setTimeout(() => {
    turns[roomCode] += 1;
    startTurn(roomCode);
  }, 3000);
}

function startTurn(roomCode){
  const players = rooms[roomCode];
  if(!players || players.length < 2) return;
  stopTimer(roomCode);

  const drawer = players[turns[roomCode] % players.length];
  drawers[roomCode] = drawer.id;
  delete chosenWords[roomCode];
  guessed[roomCode] = new Set();

  io.to(roomCode).emit("clear");
  io.to(roomCode).emit("turn_started", {
    drawerId: drawer.id,
    drawerName: drawer.name,
  });
  const choices = getThreeWords();
console.log("Choices for", drawer.name, choices);
io.to(drawer.id).emit("word_choices", choices);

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

  // socket.on("chat", (msg) => {
  //   console.log("Got message:", msg);
  //   io.to(msg.roomCode).emit("chat",msg);
  // });
  socket.on("chat", (msg) => {
  const word = chosenWords[socket.roomCode];
  const isCorrect =
    word && msg.text.trim().toLowerCase() === word.toLowerCase();

const isDrawer = drawers[socket.roomCode] === socket.id;
const hasGuessed = guessed[socket.roomCode]?.has(socket.id);

// if (isDrawer && word && msg.text.toLowerCase().includes(word.toLowerCase())) {
//   return;
// }
if ((isDrawer || hasGuessed) && word && msg.text.toLowerCase().includes(word.toLowerCase())) {
  return;
}

  if (isCorrect) {
    guessed[socket.roomCode].add(socket.id);
    const players = rooms[socket.roomCode];
const guesser = players.find((p) => p.id === socket.id);
const drawer = players.find((p) => p.id === drawers[socket.roomCode]);

const points = Math.max(120 - 20 * guessed[socket.roomCode].size, 20);
if (guesser) guesser.score += points;
if (drawer) drawer.score += 20;

io.to(socket.roomCode).emit("player_list", players);

    io.to(socket.roomCode).emit("chat", {
      name: "Game",
      text: `${msg.name} guessed the word!`,
      
    });
     if (guessed[socket.roomCode].size >= players.length - 1) {
      endTurn(socket.roomCode, "Everyone guessed!");}
    return;
  }

  io.to(socket.roomCode).emit("chat", msg);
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

// socket.on("start_game", () => {
//   turns[socket.roomCode] = 0;
//   startTurn(socket.roomCode);
// });


socket.on("start_game", () => {
  const players = rooms[socket.roomCode];
  if (!players) return;
  players.forEach((p) => (p.score = 0));
  io.to(socket.roomCode).emit("player_list", players);

  turns[socket.roomCode] = 0;
  startTurn(socket.roomCode);
});

socket.on("next_turn", () => {
  if (drawers[socket.roomCode] !== socket.id) return;
  turns[socket.roomCode] += 1;
  startTurn(socket.roomCode);
});
// socket.on("choose_word", (word) => {
//   console.log("Chosen word:", word);
// });
socket.on("choose_word", (word) => {
  if (drawers[socket.roomCode] !== socket.id) return;
  chosenWords[socket.roomCode] = word;
  console.log("Chosen word:", word);
  io.to(socket.roomCode).emit("word_chosen", { length: word.length });
  socket.emit("your_word", word);
  startTimer(socket.roomCode);
});




    socket.on("join_room",(data)=>{
      leaveCurrentRoom(socket);
    socket.join(data.roomCode);
    socket.roomCode= data.roomCode;
    if(!rooms[data.roomCode]){
      rooms[data.roomCode] = [];
    }
    rooms[data.roomCode].push({id:socket.id, name:data.name, score:0});
           io.to(data.roomCode).emit("player_list", rooms[data.roomCode]);
    console.log(rooms);
  });

  socket.on("create_room",(name)=>{
    leaveCurrentRoom(socket);
    const roomCode= generateRoomCode();
    socket.join(roomCode);
    socket.roomCode= roomCode;
    rooms[roomCode] = [{id:socket.id, name:name,score:0}];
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
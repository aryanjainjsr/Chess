const express = require("express");
const socket = require ("socket.io");
const http = require ("http");
const {Chess} = require("chess.js");
const path = require("path");

const app = express();
const server = http.createServer(app);

const io = socket(server);

const chess = new Chess();
let players = {};
let currentPlayer = "W";

app.set("view engine","ejs");
app.use(express.static(path.join(__dirname,"public")));

app.get("/", (req,res) => {
    res.render("index.ejs",{title:"Chess Game"});
});

io.on("connection", function (uniquesocket){
    console.log("connected");

    if(!players.white){
        players.white = uniquesocket.id;
        uniquesocket.emit("playerRole","w");
    }
    else if(!players.black){
        players.black = uniquesocket.id;
        uniquesocket.emit("playerRole","b");
    }
    else{
        uniquesocket.emit("spectatorRole");
    }

    // socket.on("disconnect",function(){
    //     if(uniquesocket.id === players.white){
    //         delete players.white;
    //     }
    //     else if(uniquesocket.id === players.black){
    //         delete players.black;
    //     }
    // });
    
    uniquesocket.on("move",(move) =>{
        try{
            if(chess.turn() === "w" && uniquesocket.id !== players.white)return;

            if(chess.turn() === "b" && uniquesocket.id !== players.black)return;

            const result = chess.move(move);
            if(result){
                currentPlayer = chess.turn();
                io.emit("move",move);
                io.emit("boardState",chess.fen());

                if (chess.isGameOver()) {
                    let message = "Game over. ";
                    if (chess.isCheckmate()) {
                        message += (chess.turn() === "w" ? "Black" : "White") + " wins by checkmate!";
                    } else if (chess.isDraw()) {
                        message += "It's a draw!";
                    } else if (chess.isStalemate()) {
                        message += "Stalemate!";
                    }
                    io.emit("gameOver", message);
                }
            }
            else{
                console.log("InvalidMove",move);
                uniquesocket.emit("invalidMove",move);
            }
        }
         catch(err){
             console.log("Invalid move:",move);
             uniquesocket.emit("Invalid move:",move);
         }
    });
});

server.listen(3000, function(){
    console.log("listening");
});
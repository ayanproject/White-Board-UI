const canvas = document.getElementById("whiteboard");
const ctx = canvas.getContext("2d");
const clearBtn = document.getElementById("clearBtn");
const colorPicker = document.getElementById("colorPicker");

canvas.width = window.innerWidth * 0.8;
canvas.height = window.innerHeight * 0.7;

let drawing = false;
let stompClient = null;

// ===============================
// WebSocket Connection
// ===============================
function connect() {
    const socket = new SockJS("http://localhost:8080/ws");
    stompClient = Stomp.over(socket);

    stompClient.connect({}, function () {

        stompClient.subscribe("/topic/whiteboard", function (message) {
            const data = JSON.parse(message.body);

            if (data.type === "draw") {
                drawFromServer(data);
            }

            if (data.type === "clear") {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
            }
        });
    });
}

connect();

// ===============================
// Drawing Functions
// ===============================
canvas.addEventListener("mousedown", () => drawing = true);
canvas.addEventListener("mouseup", () => {
    drawing = false;
    ctx.beginPath();
});
canvas.addEventListener("mousemove", draw);

function draw(e) {
    if (!drawing) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.strokeStyle = colorPicker.value;

    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);

    sendDrawEvent(x, y);
}

function drawFromServer(data) {
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.strokeStyle = data.color;

    ctx.lineTo(data.x, data.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(data.x, data.y);
}

// ===============================
// Send Drawing Data
// ===============================
function sendDrawEvent(x, y) {
    stompClient.send("/app/draw", {}, JSON.stringify({
        type: "draw",
        x: x,
        y: y,
        color: colorPicker.value
    }));
}

// ===============================
// Clear Board
// ===============================
clearBtn.addEventListener("click", () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    stompClient.send("/app/draw", {}, JSON.stringify({
        type: "clear"
    }));
});

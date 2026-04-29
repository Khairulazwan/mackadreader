import express from "express";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json());

let latestCard = null;

app.get("/read-mykad", (req, res) => {
    if (!latestCard) {
        return res.json([{ ReadStatus: "NO_CARD" }]);
    }

    res.json([latestCard]);
});

app.post("/set-card", (req, res) => {
    latestCard = req.body;
    res.json({ success: true });
});

app.listen(3000, () => {
    console.log("Mac MyKad server running on http://localhost:3000");
});
const fs = require("fs");
const path = require("path");

const dataFolderPath = path.join(__dirname, "../Data");

function initializeData() {
    fs.mkdirSync(dataFolderPath, { recursive: true });
}

function initializeGuildFolders(guildId) {
    if (!guildId) {
        return;
    }
    const backupFolderPath = path.join(dataFolderPath, String(guildId), "Backup");
    fs.mkdirSync(backupFolderPath, { recursive: true });
}

module.exports = {
    initializeData,
    initializeGuildFolders
};

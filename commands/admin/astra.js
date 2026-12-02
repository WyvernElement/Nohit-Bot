const NohitService = require("../../service/NohitService.js");

async function run(message, args, client, user){
    client.astraToggle = !client.astraToggle;
    return message.reply(`:cat: Role color changing ${client.astraToggle ? "un" : ""}paused! :3`);
}

module.exports = {
    run
}

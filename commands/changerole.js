const NohitService = require("../service/NohitService.js");
const DiscordService = require("../service/DiscordService");
const ModerationService = require("../service/ModerationService");

const Description = "";

async function run(message, args, client){
    DiscordService.setClient(client);

    const difficulty = args[0];
    const roleId = await NohitService.getRole(message.guildId, difficulty);
    if(!roleId){
        return message.reply("I can't seem to find that difficulty. Perchance you may have typed it wrong?");
    }
    const unlocked = await NohitService.checkUserRole(message.guildId, message.author.id, difficulty);
    if(!unlocked){
        return message.reply("Nice try, but you don't have that role. Better get to nohitting, buddy.");
    }
    const roles = await ModerationService.getAssignableRoles(message.guildId)
    await DiscordService.setRole(message.guildId, message.author.id, roleId, roles);
    return message.reply("Role granted! Now you can go flex your accomplishments, or whatever.");
}

module.exports = {
    run,
    Description
};
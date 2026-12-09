const NohitService = require("../service/NohitService.js");
const DiscordService = require("../service/DiscordService");
const ModerationService = require("../service/ModerationService");

const Description = "";

async function run(message, args, client){
    DiscordService.setClient(client);

    const difficulty = args[0];
    const difficultyStandard = await NohitService.findDifficulty(message.guildId, difficulty, false)?.name;
    if(!difficultyStandard){
        return message.reply("I can't seem to find that difficulty. Perchance you may have typed it wrong?");
    }
    const unlocked = await NohitService.checkUserRole(message.guildId, message.author.id, difficulty);
    if(!unlocked){
        return message.reply("Nice try, but you don't have that role. Better get to nohitting, buddy.");
    }
    const roles = await ModerationService.getAssignableRoles(message.guildId);
    const user = await ModerationService.getUser(message.guildId, message.author.id);
    const displayed = await DiscordService.displayRole(message.guildId, user, difficultyStandard, roles);
    if (!displayed){
        return message.reply("That difficulty doesn't have a role associated with it yet.");
    }
    return message.reply("Role granted! Now you can go flex your accomplishments, or whatever.");
}

module.exports = {
    run,
    Description
};
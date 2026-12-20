const NohitService = require("../../service/NohitService.js");
const ModerationService = require("../../service/ModerationService.js");

const Description = "Connects a set of roles to a provided difficulty.";

async function parseRole(value, guild) {
    if (!value) {
        return undefined;
    }
    const mention = String(value).match(/^<#(\d+)>$/);
    if (mention) {
        return mention[1];
    }
    if (/^\d+$/.test(value)) {
        if (await guild.roles.cache.has(value)){
            return value;
        }
    }
    return undefined;
}

async function run(message, args, client){
    if (args.length < 3){
        return message.reply("Usage: `!associaterole <list role id> <display role id> <difficulty>` - one word each, no spaces.\nExample: `!ar 12345 54321 death`");
    }
    const role = await parseRole(args[0], message.guild);
    const displayrole = await parseRole(args[1], message.guild);
    const difficulty = args[2];

    if (!role || !displayrole){
        return message.reply("One or both of those role IDs are invalid.");
    }
    if (!difficulty){
        return message.reply("That difficulty doesn't seem to exist. Did you type it right?");
    }

    const difficultyName = await NohitService.findDifficulty(message.guildId, difficulty, false)?.name;
    if(!difficultyName){
        return message.reply("Couldn't find that difficulty.");
    }

    await ModerationService.addAssignableRole(message.guildId, difficultyName, role, displayrole);
    return message.reply("**Role associated!**");
}

module.exports = {
    run,
    Description
};
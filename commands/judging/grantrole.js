const NohitService = require("../../service/NohitService.js");
const DiscordService = require("../../service/DiscordService");
const ModerationService = require("../../service/ModerationService");

const Description = "Grants a given difficulty role to a user.";

async function run(message, args, client, user){
    DiscordService.setClient(client);

    const userId = args[0].replace(/<@|>/g, "");
    const difficulty = args[1];
    const boss = args[2];

    if (!await message.guild.members.cache.has(userId) || !difficulty){
        return message.reply("Usage: `!grantrole <user id> <difficulty (optional)> <boss (optional)>` - one word each, no spaces.\nExample: `!gr 1234567890 death`");
    }

    let difficultyStandard = "";
    if(boss){
        difficultyStandard = await NohitService.findDifficulty(message.guildId, difficulty, false)?.name;
        let bossStandard = await NohitService.findBoss(message.guildId, boss);
        if(!difficultyStandard || !bossStandard){
            return message.reply("I can't seem to find that role. Maybe you typed it wrong?");
        }
        difficultyStandard = difficultyStandard + " " + bossStandard;
    }
    else{
        difficultyStandard = await NohitService.findDifficulty(message.guildId, difficulty, false)?.name;
        if(!difficultyStandard){
            difficultyStandard = await NohitService.findBoss(message.guildId, difficulty);
        }
        if(!difficultyStandard){
            return message.reply("I can't seem to find that role. Maybe you typed it wrong?");
        }
    }

    if(await ModerationService.grantUserRole(message.guildId, userId, difficultyStandard)){
        const roles = await ModerationService.getAssignableRoles(message.guildId);
        try {
            let member = await ModerationService.getUser(message.guildId, userId);
            await DiscordService.displayRole(message.guildId, member, difficultyStandard, roles);
        }
        catch(e){
            console.log(e);
        }
        return message.reply("Role granted!");
    }
    return message.reply("Role not granted. The user may already have that role, or it may not exist.");
}

module.exports = {
    run,
    Description
};
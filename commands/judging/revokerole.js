const NohitService = require("../../service/NohitService.js");
const DiscordService = require("../../service/DiscordService");
const ModerationService = require("../../service/ModerationService");

const Description = "Revokes a given difficulty role from a user.";

async function run(message, args, client, user){
    DiscordService.setClient(client);

    const userId = args[0].replace(/<@|>/g, "");
    const difficulty = args[1];
    const boss = args[2];

    if (!await message.guild.members.cache.has(userId) || !difficulty){
        return message.reply("Usage: `!revokerole <user id> <difficulty (optional)> <boss (optional)>` - one word each, no spaces.\nExample: `!rvr 1234567890 death`");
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

    if(await ModerationService.revokeUserRole(message.guildId, userId, difficultyStandard)){
        const roles = await ModerationService.getAssignableRoles(message.guildId);
        const revoke = roles.get(difficultyStandard);
        try {
            let member = await ModerationService.getUser(message.guildId, userId);
            await DiscordService.removeRole(message.guildId, member.ID, revoke.display);
            await DiscordService.removeRole(message.guildId, member.ID, revoke.base);
            return message.reply("Role revoked!");
        }
        catch (e) {
            console.error(e);
        }

    }
    return message.reply("Role not revoked. The user may not have that role, or it may not exist.");
}

module.exports = {
    run,
    Description
};
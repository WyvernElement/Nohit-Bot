const NohitService = require("../../service/NohitService.js");
const ModerationService = require("../../service/ModerationService.js");

const Description = "Deletes a provided difficulty or a provided boss within a provided difficulty.";

function parseRemoveArgs(guild, args) {
    const difficulty = NohitService.findDifficulty(guild, args[0]);
    const boss = NohitService.resolveBoss(guild, difficulty, args[1]);
    if (args.length > 1 && !boss){
        return { bossIssue: true }
    }
    return { difficulty, boss };
}

async function run(message, args, client, user) {
    if (args.length === 0) {
        return message.reply(
            "Usage: `!remove <difficulty> <optional boss>` — one word per field, no spaces. If a boss name is included, only the boss will be removed. If excluded, the difficulty itself will be removed.\nExample: `!remove Vanilla` or `!remove death br`"
        );
    }

    const parsed = parseRemoveArgs(message.guildId, args);

    if (parsed.bossIssue) {
        return message.reply("Boss not recognized.");
    }
    if (!parsed.difficulty) {
        return message.reply("Difficulty not recognized.");
    }

    if (parsed.boss){
        if (!await NohitService.deleteBoss(message.guildId, parsed.difficulty, parsed.boss)){
            return message.reply(`Failed to remove ${parsed.textName} from ${parsed.difficulty.name}`);
        }
        return message.reply(`**Removed boss \`${parsed.boss.textName}\` from \`${parsed.difficulty.name}\`.**`);
    }
    else{
        await NohitService.deleteDifficulty(message.guildId, parsed.difficulty.name);
    }

    return message.reply(`**Deleted difficulty \`${parsed.difficulty.name}\`.**`);
}

module.exports = {
    run,
    Description
};

const NohitService = require("../../service/NohitService.js");

const Description = "Disables or enables a modifier awarding a role on a given difficulty.";

function parseCreateDifficultyArgs(guild, args) {
    if (args.length < 2) {
        return undefined;
    }
    const base = NohitService.findDifficulty(guild, args[0]);
    const modifiers = args.slice(1).map(mod => NohitService.findDifficulty(guild, mod));
    if (base && modifiers) {
        return { base, modifiers };
    }
    return undefined;
}

async function run(message, args, client, user) {
    const parsed = parseCreateDifficultyArgs(message.guildId, args);
    if (!parsed) {
        return message.reply(
            "Usage: `!togglemodifier <base> <modifier(s)>`.\nExample: `!togglemodifier Death Shroomed Defiled` or `!tmod e d`"
        );
    }

    const result = await NohitService.toggleModifiers(message.guildId, parsed.base, parsed.modifiers);
    let response = `**__${parsed.base.name}__**:`;
    for (let i = 0; i < parsed.modifiers.length; i++){
        response += result [i] == null ? `\n Failed to toggle *${parsed.modifiers[i].name}*`: result[i] ? `\n*${parsed.modifiers[i].name}* modifier can now grant its role.` : `\n*${parsed.modifiers[i].name}* modifier can no longer grant its role.`;
    }
    return message.reply(response);
}

module.exports = {
    run,
    Description
};

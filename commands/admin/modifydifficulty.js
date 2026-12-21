const NohitService = require("../../service/NohitService.js");

const Description = "Allows you to change the abbreviation and emoji associated with a difficulty.";

function parseCopyDifficultyArgs(args) {
    const difficulty = args[0];
    const abbreviation = args[1];
    const emoji = args[2]?.replace("|", "");
    if (!difficulty || !abbreviation || !emoji) {
        return undefined;
    }
    return { difficulty, abbreviation, emoji };
}

async function run(message, args, client, user) {
    console.log(args);
    const parsed = parseCopyDifficultyArgs(args);
    if (!parsed) {
        return message.reply(
            "Usage: `!modifydifficulty <difficulty> <new abbreviation> <new emoji>` — one word per field, no spaces.\nIf using an emoji from another server, make sure to use the format <:name|:id>. If you do not use the | to separate the name from the :, it will fail to conserve the id when sending.\nExample: `!modifydifficulty Malice mal :madness-2:`"
        );
    }

    const difficulty = NohitService.findDifficulty(message.guildId, parsed.difficulty);
    if (!difficulty) {
        return message.reply(`No difficulty matching **${parsed.difficulty}** was found.`);
    }

    const result = await NohitService.modifyDifficulty(
        message.guildId,
        difficulty,
        parsed.abbreviation,
        parsed.emoji
    );

    if (result === undefined) {
        return message.reply("Could not modify that difficulty — check the abbreviation and emoji.");
    }
    if (result.conflict === "abbreviation") {
        return message.reply(`The abbreviation **${parsed.abbreviation}** is already in use.`);
    }

    return message.reply(
        `**Modified difficulty \`${result.name}\` (\`${result.abbreviation}\` and \`${result.emoji}\`)**.`
    );
}

module.exports = {
    run,
    Description
};

const NohitService = require("../../service/NohitService.js");
const ModerationService = require("../../service/ModerationService.js");

const Description = "Copies the details from an existing difficulty into a new difficulty.";

function parseCopyDifficultyArgs(args) {
    const name = args[0];
    const abbreviation = args[1];
    const bias = args[2];
    const emoji = args[3]?.replace("|", "");
    const source = args[4];
    if (!name || !abbreviation || !bias || !emoji || !source) {
        return undefined;
    }
    return { name, abbreviation, bias, emoji, source };
}

async function run(message, args, client, user) {
    const parsed = parseCopyDifficultyArgs(args);
    if (!parsed) {
        return message.reply(
            "Usage: `!copydifficulty <name> <abbreviation> <bias> <emoji> <source>` — one word per field, no spaces.\nIf using an emoji from another server, make sure to use the format <:name|:id>. If you do not use the | to separate the name from the :, it will fail to conserve the id when sending.\nExample: `!copydifficulty Malice M Calamity :malice: Death`"
        );
    }

    const source = NohitService.findDifficulty(message.guildId, parsed.source);
    if (!source) {
        return message.reply(`No difficulty matching **${parsed.source}** was found.`);
    }
    if (source.isModifier){
        return message.reply("The main purpose of this role is to copy all the bosses and allowed modifiers over, you know. It's for base difficulties only, not modifiers.");
    }

    const config = await ModerationService.getConfig(message.guildId)
    const parsedBias = config.parseReview(parsed.bias);
    if (!parsedBias) {
        return message.reply(`The bias **${parsed.bias}** is incomprehensible.`);
    }

    const result = await NohitService.copyDifficulty(
        message.guildId,
        parsed.name,
        parsed.abbreviation,
        parsed.emoji,
        parsed.source,
        parsedBias
    );

    if (result === undefined) {
        return message.reply("Could not create that difficulty — check the name and abbreviation.");
    }
    if (result.conflict === "name") {
        return message.reply(`A difficulty named **${parsed.name}** already exists.`);
    }
    if (result.conflict === "abbreviation") {
        return message.reply(`The abbreviation **${parsed.abbreviation}** is already in use.`);
    }

    return message.reply(
        `**Created base difficulty \`${result.name}\` (\`${result.abbreviation}\`) copied from \`${source.name}\`**.`
    );
}

module.exports = {
    run,
    Description
};

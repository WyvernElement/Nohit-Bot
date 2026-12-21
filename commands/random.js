const { buildNohitEmbed } = require("../discord/embed_builder.js");
const NohitService = require("../service/NohitService.js");

const {parseForKeywords} = require("../discord/argument_util");

const Description = "Finds a random nohit for you to gaze upon!";

async function run(message, args, client, user){
    const parsed = parseForKeywords(message.guildId, args);

    const alias = NohitService.nohitData.getBoss(message.guildId, parsed.Boss?.name);
    const bossName = parsed.Boss?.textName ?? NohitService.nohitData.getBoss(message.guildId, alias) ?? alias;
    const verif = parseVerification(args[0] ?? parsed.Boss?.name); // Equivalent to args.shift() because I didn't think ahead well
    const filteredNohits = NohitService.nohitData.nohits.get(message.guildId).values().filter((e) => 
        e.UserComment !== "Deleted" && e.UserID !== 0 &&
        (bossName ? e.Boss === bossName : true) &&
        (parsed.Diff ? e.Difficulty === parsed.Diff : true) &&
        (verif ? e.Verification === verif : true)
    ).toArray();
    const nohitArray = (filteredNohits.length === 0)
        ? NohitService.nohitData.nohits.get(message.guildId).values().toArray()
        : filteredNohits;

    const replyPayload = await buildNohitEmbed(nohitArray[Math.floor(Math.random() * nohitArray.length)], message.guild.id);
    return message.reply({embeds: [replyPayload]});
}

function parseVerification(key){
    if (!key){
        return undefined;
    }
    if ("verified".includes(key.toLowerCase()) || "real".includes(key.toLowerCase())){
        return "Verified";
    }
    if ("disqualified".includes(key.toLowerCase()) || "dq" === key.toLowerCase()){
        return "Disqualified";
    }
    return undefined;
}

module.exports = {
    run,
    Description
}
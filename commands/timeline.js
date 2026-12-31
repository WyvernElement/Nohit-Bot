const DiscordService = require("../service/DiscordService");
const NohitService = require("../service/NohitService.js");
const {getJourneyAndReply} = require("../discord/argument_util");
const {v, dq} = require("../discord/emoji_util");

const Description = "Displays a journey in the order its nohits were submitted in."; 

function verificationEmoji(nohit){
    if (nohit.Verification === "Pending"){
        return ":question:";
    }
    if (nohit.Verification === "Verified"){
        return v;
    }
    return dq;
}

async function nohitsInSubmissionOrder(guildId, difficulty, ids){
    const nohits = [];
    for (const id of ids){
        const nohit = await NohitService.lookup(guildId, id);
        if (NohitService.resolveBoss(guildId, difficulty, nohit.Boss)){
            nohits.push(nohit);
        }
    }
    nohits.sort((a, b) => new Date(a.Timestamp) - new Date(b.Timestamp));
    return nohits;
}

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply( "Usage: `!timeline <id>` or `!timeline <difficulty> <user (optional)>`.\nExample: `!timeline 101`, `!t d 1233943368426328094`")
    }

    const { journey, parsed } = await getJourneyAndReply(message, user, args, true);
    if (!parsed){
        return;
    }
    

    const resolved = NohitService.resolveDifficulty(message.guildId, journey.Difficulty);
    const difficulty = resolved ? resolved.base : NohitService.findDifficulty(message.guildId, journey.Difficulty);
    if (!difficulty){
        return message.reply("Sorry, this journey can't be displayed as the difficulty it represents no longer exists.")
    }

    let response = `**__${await DiscordService.getDisplayName(journey.UserID, message.guild.id)} on ${journey.Difficulty}__**  ${resolved.emojis.join("")}
ID: ${journey.ID}${journey.Playlist ? "\nPlaylist: <" + journey.Playlist + ">" : ""}
${v} = Verified
${dq} = Disqualified, needs redo
:question: = Submitted, yet to be reviewed\n`;

    const nohits = await nohitsInSubmissionOrder(message.guildId, difficulty, journey.NohitIDs);
    for (const nohit of nohits){
        const [year, month, day] = nohit.Timestamp.slice(0, 10).split('-');
        const formattedDate = `${month}/${day}/${year}`;
        response += `\n${nohit.ID} - ${nohit.Boss} - ${verificationEmoji(nohit)} - *${formattedDate}*`;
    }

    const specials = await nohitsInSubmissionOrder(message.guildId, difficulty, journey.SpecialIDs);
    if (specials?.length){
        response += "\n\n**__Special Nohits__**";
        for (const nohit of specials){
            const [year, month, day] = nohit.Timestamp.slice(0, 10).split('-');
            const formattedDate = `${month}/${day}/${year}`;
            const boss = NohitService.resolveBoss(message.guildId, difficulty, nohit.Boss);
            response += `\n${nohit.ID} - ${nohit.Boss} ${boss ? boss.emoji + ' ' : ""}- ${verificationEmoji(nohit)} - *${formattedDate}*`;
        }
    }

    if (nohits?.length + specials?.length === 0){
        response += "\n*I'm afraid nothing's been submitted to this journey.*"
    }

    if (journey.Comment.length > 0){
        response += `\n\n**__Commentary:__**\n"${journey.Comment}"`;
    }

    const remaining = (difficulty.bosses.length - journey.getTotal()) + journey.DQ;
    response += `\n\n**__Totals:__**
${journey.DQ} DQs, ${journey.Pending} pending, and ${journey.V} verified nohits.
**${(remaining === 0) ?  "This nohit journey is completed!!" : `${remaining} nohit${remaining === 1 ? "" : "s"} remain.`}**`;

    const messages = [];
    while (response.length > 2000){
        const index = response.lastIndexOf("\n", 2000)
        messages.push(response.slice(0, index));
        response = response.slice(index);
    }
    messages.push(response);

    await message.reply(messages.shift())
    for (const response of messages){
        await message.channel.send(response);
    }
}

module.exports = {
    run,
    Description
}
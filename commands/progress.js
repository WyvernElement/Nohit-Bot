const DiscordService = require("../service/DiscordService");
const NohitService = require("../service/NohitService.js");
const {getJourneyAndReply} = require("../discord/argument_util");
const {v, dq} = require("../discord/emoji_util");

const Description = "Displays a journey by ID or boss, difficulty, and user."; 

function verificationEmoji(nohit){
    if (nohit.Verification === "Pending"){
        return ":question:";
    }
    if (nohit.Verification === "Verified"){
        return v;
    }
    return dq;
}

function findBoss(difficulty, bossName){
    if (!difficulty?.bosses){
        return undefined;
    }
    return difficulty.bosses.find(boss => boss.name === bossName.toLowerCase().replaceAll(" ", "") || boss.textName === bossName);
}

function progressionOrder(difficulty, bossName){
    const boss = findBoss(difficulty, bossName?.Boss) ?? bossName;
    const order = Number(boss?.progressionOrder);
    return Number.isFinite(order) ? order : Number.POSITIVE_INFINITY;
}

function compareNohits(difficulty, a, b){
    const orderDiff = progressionOrder(difficulty, a) - progressionOrder(difficulty, b);
    if (orderDiff !== 0){
        return orderDiff;
    }
    return Number(a.ID) - Number(b.ID);
}

async function nohitsInProgressionOrder(guildId, difficulty, ids, titles){
    const nohits = [];
    for (const id of ids){
        const nohit = await NohitService.lookup(guildId, id);
        if (NohitService.resolveBoss(guildId, difficulty, nohit.Boss)){
            nohits.push(nohit);
        }
    }
    if (titles){
        nohits.push({ Boss: "**__Pre-Hardmode__**", progressionOrder: -0.1 })
        nohits.push({ Boss: "**__Hardmode__**", progressionOrder: progressionOrder(difficulty, { Boss: "wallofflesh" }) + 0.1 })
        nohits.push({ Boss: "**__Post-Moon Lord__**", progressionOrder: progressionOrder(difficulty, { Boss: "moonlord" }) + 0.1 })
    }
    nohits.sort((a, b) => compareNohits(difficulty, a, b));
    return nohits;
}

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply( "Usage: `!progress <id>` or `!progress <difficulty> <user>`.\nExample: `!progress 101`, `!p d 1233943368426328094`")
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

    let response = `**__${await DiscordService.getDisplayName(journey.UserID, message.guild.id)} on ${journey.Difficulty}__** ${resolved.emojis.join("")}
ID: ${journey.ID}${journey.Playlist ? "\nPlaylist: <" + journey.Playlist + ">" : ""}
${v} = Verified
${dq} = Disqualified, needs redo
:question: = Submitted, yet to be reviewed\n`;

    const sortedNohits = await nohitsInProgressionOrder(message.guildId, difficulty, journey.NohitIDs, !difficulty.special);
    for (const nohit of sortedNohits){
        if (!nohit?.ID){
            if (sortedNohits[sortedNohits.indexOf(nohit) + 1]?.ID){
                response += `\n${nohit.Boss}`;
            }
            continue;
        }
        response += `\n${nohit.ID} - ${nohit.Boss} - ${verificationEmoji(nohit)}`;
    }

    const specials = await nohitsInProgressionOrder(message.guildId, difficulty, journey.SpecialIDs, false);
    if (specials?.length){
        response += "\n\n**__Special Nohits__**";
        for (const nohit of specials){
            const boss = NohitService.resolveBoss(message.guildId, difficulty, nohit.Boss);
            response += `\n${nohit.ID} - ${nohit.Boss} ${boss ? boss.emoji + ' ' : ""}- ${verificationEmoji(nohit)}`;
        }
    }

    if (sortedNohits?.length + specials?.length === 3){ // 3 from the titles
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
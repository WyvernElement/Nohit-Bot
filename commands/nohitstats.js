const NohitService = require("../service/NohitService.js");
const { buildStatsEmbed } = require("../discord/embed_builder.js");
const { getCommands, startTime } = require("../index.js");
const DiscordService = require("../service/DiscordService.js");

const Description = "unfinished but will show a collection of misc overall stats regarding nohits and journeys";

async function run(message, args, client, user){
    const {Stats: NStats, Diffs: NDiffs, Bosses, Users} = await NohitService.nohitStats(message.guildId);
    const {Stats: JStats, Diffs: JDiffs} = await NohitService.journeyStats(message.guildId);

    const b = "\n-------------------------";

    let journeys = "";
    for (const [diff, item] of new Map([...JDiffs.entries()].sort((a, b) => b[1].T - a[1].T))){
        if (diff && item.C > 0){
            journeys += `\n**[${diff}]** - ${item.C}`;
        }
    }

    let journeyStats = `**${JStats.C}** journeys have been completed${b}
There is an average journey completion rate of **${Math.round(JStats.P)/100}%**${b}
Number of completed journeys per difficulty:${journeys}`



    const firstNohit = Date.parse((await NohitService.lookup(message.guildId, 1)).Timestamp);
    const timeSince = (new Date() - firstNohit) / 1000; // In seconds
    const Days = Math.floor(timeSince / 86400),
        Hours = Math.floor(timeSince % 86400 / 3600),
        Minutes = Math.floor(timeSince % 3600 / 60),
        Seconds = Math.floor(timeSince % 60);

    const commands = getCommands() + 1;
    const commandTime = (new Date() - startTime) / 1000;

    const mV = { max: 0, key: ""},
        mDQ = { max: 0, key: ""},
        mT = { max: 0, key: ""},
        lV = { min: Infinity, key: ""},
        lDQ = { min: Infinity, key: ""},
        lT = { min: Infinity, key: ""};

    for (const [key, value] of Bosses){
        if (value.Special){
            continue;
        }

        if (value.V > mV.max) {
            mV.max = value.V;
            mV.key = key;
        }
        if (value.DQ > mDQ.max) {
            mDQ.max = value.DQ;
            mDQ.key = key;
        }
        if (value.T > mT.max) {
            mT.max = value.T;
            mT.key = key;
        }
        if (value.V < lV.min) {
            lV.min = value.V;
            lV.key = key;
        }
        if (value.DQ < lDQ.min) {
            lDQ.min = value.DQ;
            lDQ.key = key;
        }
        if (value.T < lT.min) {
            lT.min = value.T;
            lT.key = key;
        }
    }

    let T = { value: 0, key: "" },
        V = { value: 0, key: "" };
        total = 0;
    for (const [id, stats] of Users){
        if (stats.T > T.value){
            T.value = stats.T;
            T.key = id;
        }
        if (stats.V > V.value){
            V.value = stats.V;
            V.key = id;
        }
        if (stats.T > 0){
            total++;
        }
    }

    let timeStats = `It has been **${Days} days, ${Hours} hours, ${Minutes} minutes, and ${Seconds} seconds** since the first nohit submission!${b}
There has been an average of **${Math.round(NStats.T / timeSince * 8640000)/100}** nohits submitted per day${b}
**${commands}** commands have been run since the bot was last restarted, with an average of **${Math.round(commands / commandTime * 8640000)/100}** per day${b}
The most-submitted boss is **${mT.key}**, with ${mT.max} total submissions, accounting for **${Math.round(mT.max / NStats.T * 10000)/100}%** of all submitted nohits.${b}
The least-submitted boss is **${lT.key}**, with ${lT.min} total submissions, accounting for **${Math.round(lT.min / NStats.T * 10000)/100}%** of all submitted nohits.${b}
**${total}** different users have submitted at least one nohit to the bot
The user with the most verified nohits is **${await DiscordService.getDisplayName(V.key, message.guildId)}**, and the user with the most submitted in total is **${await DiscordService.getDisplayName(T.key, message.guildId)}**.`;



    let nohits = "";
    for (const [diff, item] of new Map([...NDiffs.entries()].sort((a, b) => b[1].T - a[1].T))){
        if (diff && diff != "Deleted"){
            nohits += `\n**[${diff}]** - ${item.T}`;
        }
    }

    let nohitStats = `Total: **${NStats.T}**
*(${NStats.T - NStats.D} entries, ${NStats.D} deletions)*
Verified: **${NStats.V}**
Pending: **${NStats.P}**
Disqualified: **${NStats.DQ}**${b}
Most verified boss: **${mV.key}** has **${mV.max}** submissions
Most disqualified boss: **${mDQ.key}** with **${mDQ.max}** submissions${b}
Least verified boss: **${lV.key}** with **${lV.min}** submissions
Least disqualified boss: **${lDQ.key}** with **${lDQ.min}** submissions${b}
The most commonly submitted difficulties:${nohits}`;

    const replyPayload = await buildStatsEmbed(journeyStats, timeStats, nohitStats);
    return message.reply({embeds: [replyPayload]});
}

module.exports = {
    run,
    Description
};
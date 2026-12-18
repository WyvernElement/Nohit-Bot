const fs = require("fs");
const path = require("path");

const DiscordService = require("../service/DiscordService");
const NohitService = require("../service/NohitService.js");
const ModerationService = require("../service/ModerationService.js");
const {v, dq} = require("./emoji_util");

const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle} = require('discord.js');
const { formatTimestamp } = require("./time_util");
const { getAliases } = require("../index.js");
const { diff } = require("util");





async function buildNohitEmbed(nohit, guildId){
    //takes in a nohit, returns an embed.
    const embed = new EmbedBuilder()
    .setColor(getColor(nohit.Verification))
    .setTitle(`${nohit.Boss} on ${nohit.Difficulty} mode`)
    .setURL(nohit.Url)
    .setAuthor({name: await DiscordService.getDisplayName(nohit.UserID, guildId), iconURL: await DiscordService.getProfilePicture(nohit.UserID, guildId)})
    .setDescription(`ID: ${nohit.ID}\nSubmitted on: ${formatTimestamp(nohit.Timestamp)}`)
    .addFields(
        {name: 'User Comment', value: (nohit.UserComment === "") ? "No user comment" : nohit.UserComment},
        {name: `${nohit.Verification} ${(nohit.Verification === "Pending") ? "verification": ""}`, value: (nohit.JudgeComment === "Pending") ? "No judge comment" : nohit.JudgeComment},
    )
    .setFooter({text: `${await getFooter(nohit, guildId)}`});
    return embed;
}

function getColor(Verification){
    switch(Verification){
        case "Verified":
            return 0x73B466;
        case "Disqualified":
            return 0xE03322;
        case "Pending":
            return 0xF4D848;
    }
}

function resolveEmoji(Verification){
    switch(Verification){
        case "Verified":
            return v;
        case "Disqualified":
            return dq;
        case "Pending":
            return ":question:";
    }
}

async function getFooter(nohit, guildId){
    if(nohit.Verification === "Pending"){
        return "This nohit is pending review."
    }
    else{
        return (`${nohit.Verification} by ${await DiscordService.getDisplayName(nohit.JudgeID)}`);
    }
}





async function buildCatalogueEmbed (guildId, nohits, verified, disqualified, sameDiff, sameBoss){
    //takes in array of nohits, returns embed
    const bossName = sameBoss ? nohits[0].Boss : undefined;
    const embed = new EmbedBuilder()
        .setColor(0xE03322)
        .setTitle(`${bossName ?? "All Bosses"}${(disqualified) ? " Disqualifications" : ""}${sameDiff ? ` on ${sameDiff}` : ""}`)
        .setDescription(`Here are ${nohits.length} of the latest ${(disqualified) ? "disqualified " : ""}nohits for ${bossName ?? "all bosses"}${sameDiff ? ` on ${sameDiff}` : ""}. All are ${verified? 'verified and' : ''} in descending order from most recent submission to earliest.`)
        .addFields(await constructFields(guildId, nohits, verified, !sameBoss, !sameDiff));
    return embed;
}

async function constructFields(guildId, nohits, verified, boss, diff){
    let fields = [];
    for(const nohit of nohits){
        const Difficulty = NohitService.resolveDifficulty(guildId, nohit.Difficulty);
        if (!Difficulty){
            continue;
        }
        const emoji = Difficulty.emojis.join("");
        fields.push({
            name: `**\[${nohit.ID}\] ${diff ? emoji + " " : ""}${await DiscordService.getDisplayName(nohit.UserID, guildId)}${boss ? ` - ${nohit.Boss}` : ""}${!verified? ' - ' + resolveEmoji(nohit.Verification) : ''} **`,
            value: `[Submitted: ${formatTimestamp(nohit.Timestamp)}](${nohit.Url})`
        });
    }
    return fields;
}





async function buildOverviewEmbed(guildId, user){
    let journeys = [];
    let total = 0;
    let vs = 0;
    let dqs = 0;
    for (const [difficulty, id] of user.OwnedNohits){
        const journey = await NohitService.lookupJourney(guildId, id);
        if (!NohitService.resolveDifficulty(guildId, journey.Difficulty)){
            continue;
        }
        total += journey.getTotal();
        vs += journey.V;
        dqs += journey.DQ;
        journeys.push(journey);
        for (const id of journey.SpecialIDs){
            const nohit = await NohitService.lookup(guildId, id);
            switch (nohit.Verification){
                case "Verified":
                    vs++;
                    break;
                case "Disqualified":
                    dqs++;
                    break;
            }
            total++;
        }
    }
    const embed = new EmbedBuilder()
    .setColor(Math.floor(Math.random() * 0x1000000).toString(16).padStart(6, '0'))
    .setTitle(`Overview for ${await DiscordService.getDisplayName(user.ID, guildId)}`)
    .setDescription(`This user has submitted **__${total}__** total nohits, out of which:\n**${vs}** have been verified,\n**${dqs}** have been disqualified,\nand **${total - vs - dqs}** are still pending review.`)
    .addFields(
        await journeyFields(guildId, journeys)
    )
    .setFooter({text: `This user is pretty cool!`});
    return embed;
}

async function journeyFields(guildId, journeys){
    let fields = [];
    for (const j of journeys){
        if (j.NohitIDs.length + j.SpecialIDs.length === 0){
            continue;
        }
        let special = "";
        for (const s of j.SpecialIDs){
            const nohit = await NohitService.lookup(guildId, s);
            const emoji = nohit.Verification === "Pending" ? ':question:' : nohit.Verification === "Verified" ? v : dq;
            special += `\n[${nohit.Boss}](<${nohit.Url}>) - ${emoji}`
        }
        const link = j.Playlist;
        if (link != undefined){
            special += `\n[Playlist](<${link}>)`;
        }
        const resolved = NohitService.resolveDifficulty(guildId, j.Difficulty);
        fields.push({
            name: `**[${j.ID}] - ${j.Difficulty} ${resolved.emojis.join("")}**`,
            value: `${(j.V > 0) ? `\nVerified: ${j.V}` : ""}${(j.DQ > 0) ? `\nDisqualified: ${j.DQ}` : ""}${(j.Pending > 0) ? `\nPending: ${j.Pending}` : ""}${special}`
        })
    }
    return fields;
}





async function buildHelpEmbed(judge, admin, arg){
    const embed = new EmbedBuilder()
    .setColor(0xFF0000)
    .setTitle(`Click here for a complete list of commands, their descriptions, and how to use them!`)
    .setDescription(((judge && arg != "j")
        ? "Use `!help j` for a list of judging commands!"
        : " ") + ((admin && arg != "a")
        ? "Use `!help a` for a list of admin commands!"
        : " ")
)
    .addFields(
        await reorder(await commands(judge && arg == "j", admin && arg == "a"))
    )
    return embed;
}

async function reorder(fields){
    const order = [
        "submit",                   "review",
        "requestreview",            "judgerecomment",
        "lookup",                   "completejourney",
        "lookupdq",                 "ignorejourney",
        "progress",                 "delete",
        "remaining",                "addalias",
        "changerole",               "removealias",
        "document",                 "togglesubmissions",
        "recomment",                "allowmodifier",
        "journeycomment",           "grantrole",
        "removerequest",            "revokerole",
        "playlist",                 "addjudge",
        "overview",                 "removejudge",
        "profile",                  "addjudgealiases",
        "leaderboard",
        "catalogue",
        "cataloguedqs",
        "catalogueall",
        "dqblacklist",
        "queue",
        "random",
        "timeline",
        "veterans",
        "aliases",
        "nohitstats"
    ];
    const reorder = order;
    for (const item of fields){
        const index = order.indexOf(item.name.split(" ")[0]);
        if (index === -1){
            item.value = "No index provided"
            reorder.push(item);
        }
        else{
            reorder[index] = item;
        }
    }
    return reorder.filter((e) => e.name);
}

async function commands(judge, admin){
    const folder = "../commands/" + (judge ? "judging/" : "") + (admin ? "admin/" : "");
    const commandDir = path.join(__dirname, folder);
    const fields = [];
    for (const dir of fs.readdirSync(commandDir)){
        let name = path.parse(path.join(commandDir, dir)).name
        const blacklist = ["admin", "judging", "help", "joke"]
        if (!blacklist.includes(name)){
            const command  = require(folder + name);
            if (getAliases(name)){
                name += " - " + [...getAliases(name)].join(", ")
            }
            fields.push({
                name: name,
                value: command.Description ?? "No description provided"
            });
        }
    }
    return fields;
}





async function buildStatsEmbed(journeyStats, timeStats, nohitStats){
    const embed = new EmbedBuilder()
    .setColor(0x00ffff)
    .setTitle(`Nohit Submission Stats`)
    .setDescription(`Statistics for the current nohit database`)
    .addFields(
        { name: "Journey Stats", value: journeyStats, inline: true },
        { name: "Time Stats", value: timeStats, inline: true },
        { name: "Nohit Stats", value: nohitStats, inline: true });
    return embed;
}


async function aliasButtons(page, total){
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId("alias:back")
            .setLabel("Back")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(page <= 0),
        new ButtonBuilder()
            .setCustomId("alias:next")
            .setLabel("Next")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(page >= total - 1)
    );
}


async function buildAliasesEmbeds(rDifficulty, aliasV){
    let fields = await aliasFields(rDifficulty, aliasV);
    let embeds = [];
    let i = 1;
    for(const field of fields){
        const embed = new EmbedBuilder()
            .setColor(0x00ffff)
            .setTitle(`Boss aliases for ${rDifficulty.standard}`)
            .setDescription(`Aliases are not case sensitive. The original names will also work.`)
            .addFields(field)
            .setFooter({text: `Page ${i} of ${fields.length}`});
        i++;
        embeds.push(embed);
    }
    return embeds;
}

async function aliasFields(rDifficulty, aliasV){
    const sortedBosses = rDifficulty.base.bosses.sort((a, b) => compareBosses(a, b));
    let aliases = [...aliasV];
    let fields = [];
    for (const boss of sortedBosses){
        const filtered = aliases.filter(([key, value]) => value === boss.name).map(([key]) => key);
        const fstring = filtered.join((filtered.length > 2) ? ", " : " ");
        const index = fstring.lastIndexOf(" ");
        fields.push({
            name: `${boss.textName}`,
            value: (filtered.length > 1) ? `${fstring.slice(0, index)} and${fstring.slice(index)}` : (filtered.length === 1) ? fstring : "This boss has no aliases! </3",
            inline: true
        })
        
    }
    let splits = [];
    for(let i = 0; i < sortedBosses.length; i += 15){
        splits.push(fields.slice(i, i + 15));
    }
    return splits;
}

function compareBosses(a, b){
    let aorder = Number(a.progressionOrder);
    aorder = Number.isFinite(aorder) ? aorder : Number.POSITIVE_INFINITY;
    let border = Number(b.progressionOrder);
    border = Number.isFinite(border) ? border : Number.POSITIVE_INFINITY;
    return aorder - border;
}





async function buildBoardEmbed(totalNohits, verifiedNohits, page, id){
    if (!Number.isFinite(page)){
        page = undefined;
    }
    const embed = new EmbedBuilder()
    .setColor(0xFFD700)
    .setTitle(`Leaderboard`)
    .setDescription("Use `!lb #` to see any page of the leaderboard!")
    .addFields(boardFields(totalNohits, verifiedNohits, page, id))
    .setFooter({text: "Better get to nohitting!"});
    return embed;
}

function boardFields(total, verified, page, id){
    const pageLength = 15;
    const offset = page
        ? { t: Math.min(--page, Math.ceil(total.length / pageLength) - 1) * pageLength,
            v: Math.min(page, Math.ceil(total.length / pageLength) - 1) * pageLength }

        : { t: Math.floor(total.findIndex(e => e[0] === id) / pageLength) * pageLength,
            v: Math.floor(verified.findIndex(e => e[0] === id) / pageLength) * pageLength,
        };

    let totalPage = "";
    for (let i = offset.t; i < offset.t + pageLength; i++){
        if(total.length <= i){
            break;
        }
        const num = total[i][1].T;
        const userId = total[i][0];
        if (userId === id){
            totalPage += `**${i + 1}. ${emoji(i + 1)} :star: <@${userId}> - [${num}]\n**`;
        }
        else{
            totalPage += `${i + 1}. ${emoji(i + 1)} <@${userId}> - *[${num}]*\n`;
        }
    }
    let verifiedPage = "";
    for (let i = offset.v; i < offset.v + pageLength; i++){
        if(verified.length <= i){
            break;
        }
        const num = verified[i][1].V;
        const userId = verified[i][0];
        if (userId === id){
            verifiedPage += `**${i + 1}. ${emoji(i + 1)} :star: <@${verified[i][0]}> - [${num}]**\n`;
        }
        else{
            verifiedPage += `${i + 1}. ${emoji(i + 1)} <@${verified[i][0]}> - *[${num}]*\n`;
        }
    }

    const fields = [
        {
            name: "Total nohits submitted",
            value: totalPage,
            inline: true
        },
        {
            name: "Total nohits verified",
            value: verifiedPage,
            inline: true
        }
    ]

    return fields;
}

function emoji(value){
    if (value > 500){
        return "";
    }
    else if (value > 250){
        return ":beginner:";
    }
    else if (value > 200){
        return ":sparkling_heart:";
    }
    else if (value > 150){
        return ":stars:";
    }
    else if (value > 100){
        return ":cloud_lightning:";
    }
    else if (value > 90){
        return ":dvd:";
    }
    else if (value > 80){
        return ":cd:";
    }
    else if (value > 70){
        return ":dvd:";
    }
    else if (value > 60){
        return ":up:";
    }
    else if (value > 50){
        return ":ribbon:";
    }
    else if (value > 40){
        return ":mirror_ball:";
    }
    else if (value > 30){
        return ":magic_wand:";
    }
    else if (value > 20){
        return ":reminder_ribbon:";
    }
    else if (value > 15){
        return ":phoenix:";
    }
    else if (value > 10){
        return ":gem:";
    }
    else if (value > 5){
        return ":heart_on_fire:";
    }
    switch (value){
        case 5:
        case 4:
            return ":dizzy:";
        case 3:
            return ":third_place:";
        case 2:
            return ":second_place:";
        case 1:
            return ":first_place:";
    }
}





// original profile embed

/*async function buildProfileEmbed(guild, user, top, nohits, journeys){
    const nohit = await NohitService.lookup(guild, user.featuredNohit);
    const roles = user.roles.map(e => NohitService.findDifficulty(guild, e)?.emoji ?? "");
    const config = await ModerationService.getConfig(guild)
    const description = `${user.selectedTitle ? `***${user.selectedTitle}***\n` : ""}${user.nohitStatus?.length > 0 ? user.nohitStatus : ""}`;
    const embed = new EmbedBuilder()
    .setColor(Number(config.getTitleColor(user.selectedTitle) ?? 0xD3D3D3))
    .setTitle(`${await DiscordService.getDisplayName(user.ID, guild)}'s Profile ${roles.join(" ")}`)
    .setThumbnail(await DiscordService.getProfilePicture(user.ID, guild, 64))
    .setDescription(description.length > 0 ? description : "I don't think it's actually possible for this message to show up, so if you're seeing this, congratulations! You broke something!")
    .addFields([
        ...(nohit ? [{
            name: `**Featured Nohit** ${resolveEmoji(nohit.Verification)}`,
            value: await getFeaturedNohit(guild, nohit),
            inline: true
        }] : []),
        {
            name: "**Nohit Stats**",
            value: getNohitStats(top, nohits),
            inline: true
        },
        {
            name: "**Journey Stats**",
            value: await getJourneyStats(guild, user, journeys)
        }
    ])
    .setFooter({text: "Better get to nohitting!"});
    return embed;
}

async function getFeaturedNohit(guild, nohit){
    const diff = NohitService.resolveDifficulty(guild, nohit.Difficulty);
    if (!diff){
        return "This nohit cannot be displayed!";
    }

    let value = `[**__${nohit.Boss}__**](${nohit.Url}) ${diff.emojis.join("")}
ID: ${nohit.ID}
Submitted at: ${formatTimestamp(nohit.Timestamp)}

**User Comment**
${nohit.UserComment.replace(/(\*|_|\\)/g, "\\$1")}
**${nohit.Verification} ${(nohit.Verification === "Pending") ? "verification": ""}**
${(nohit.JudgeComment === "Pending") ? "No judge comment" : nohit.JudgeComment}
** **`;
    
    return value;
}

function getNohitStats(top, nohits){
    const totalPercent = Math.round(10000*top.User.T / nohits.T)/100;
    const verifiedPercent = Math.round(10000*top.User.V / nohits.V)/100;
    const trPercent = Math.ceil(100*(top.User.TR + 1) / top.Total.length);
    const vrPercent = Math.ceil(100*(top.User.VR + 1) / top.Verified.length);

    const value = `**__Submissions:__**
- **${top.User.T}** nohits submitted, **${totalPercent}%** of all nohits
- **${top.User.V}** nohits verified, **${verifiedPercent}%** of all verifications

**__Ranking:__**
- **${top.User.TR + 1}${getSuffix(top.User.TR + 1)}** in submissions, top **${trPercent}%** of all users
- **${top.User.VR + 1}${getSuffix(top.User.VR + 1)}** in verifications, top **${vrPercent}%** of all users
** **`;
    return value;
}

function getSuffix(value){
    switch (value) {
        case 11:
        case 12:
        case 13:
            return "th"
    }
    const end = value % 10;
    switch (end) {
        case 1:
            return "st";
        case 2:
            return "nd";
        case 3:
            return "rd";
        default:
            return "th";
    }
}

async function getJourneyStats(guild, user, journeys){
    const nrPercent = Math.ceil(100*(journeys.User.NR + 1) / journeys.length);

    let value = `**__Completion:__**
- **${journeys.User.N}** journeys completed${(journeys.User.S > 0) ? `\n- **${journeys.User.S}** miscellaneous journeys completed` : ""}
- Ranked **${journeys.User.NR + 1}${getSuffix(journeys.User.NR + 1)}** for journeys completed, in the top **${nrPercent}%**

**__Active Journeys:__**`;
    let submitted = [];
    let verified = [];
    for (const id of user.OwnedNohits.values()){
        const journey = await NohitService.lookupJourney(guild, id);
        const diff = NohitService.resolveDifficulty(guild, journey.Difficulty);
        if (journey.Pending + journey.V === 0 || !diff || journey.Finished || diff.base.special){
            continue;
        }

        if (journey.Completed){
            const verifPercent = Math.round(100*journey.V / diff.base.bosses.length);
            verified.push({ ver: true, p: verifPercent, journey, emoji: diff.emojis.join(" ") });
        }
        else{
            const basePercent = Math.round(100*(journey.V + journey.Pending) / diff.base.bosses.length);
            submitted.push({ ver: false, p: basePercent, journey, emoji: diff.emojis.join(" ") });
        }
    }
    if (submitted.length + verified.length === 0){
        value += "None!";
    }
    else{
        submitted.sort((a, b) => b.p - a.p);
        verified.sort((a, b) => b.p - a.p);

        for (const { ver, p, journey, emoji } of verified.concat(submitted)){
            const toAdd = `\n${emoji} \`${journey.Difficulty}\` ${p}% ${ver ? v : ":question:"}`;
            if (value.concat(toAdd).length < 1024){
                value += toAdd
            }
        }
    }

    return value;
}*/


module.exports = {buildNohitEmbed, buildCatalogueEmbed, buildOverviewEmbed, buildHelpEmbed, buildStatsEmbed, buildAliasesEmbeds, buildBoardEmbed, buildProfileEmbed, aliasButtons};
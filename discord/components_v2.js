const DiscordService = require("../service/DiscordService.js");
const NohitService = require("../service/NohitService.js");
const ModerationService = require("../service/ModerationService.js");

const { ContainerBuilder, ModalBuilder,
    StringSelectMenuBuilder, StringSelectMenuOptionBuilder,
    TextInputBuilder, TextInputStyle, ButtonStyle } = require('discord.js');
const {v, dq} = require("./emoji_util");





async function buildCustomizationModal(interaction, user, id){
    const config = await ModerationService.getConfig(interaction.guildId);
    const titleOptions = [];
    for (const title of user.nohitTitles){
        const desc = config.profileTitles.get(title).fancy;

        const option = new StringSelectMenuOptionBuilder()
			.setLabel(title)
			.setValue(title)
            .setDefault(title === user.selectedTitle);
        if (desc){
            option.setDescription(desc)
        }
        
        titleOptions.push(option);
    }
    const nohit = await NohitService.lookup(interaction.guildId, user.featuredNohit);

    const modal = new ModalBuilder()
    .setCustomId(id)
    .setTitle('Customize your profile!')
    if (titleOptions.length > 0){
    modal.addLabelComponents((label) => label
        .setLabel('Select a Profile Title:')
        .setStringSelectMenuComponent(new StringSelectMenuBuilder()
		    .setCustomId('title')
		    .setPlaceholder(`No title selected! Somehow!`)
		    .addOptions(...titleOptions.slice(0,25)) // cap of 25 per dropdown
        ))
    }
    modal.addLabelComponents((label) => label
        .setLabel('Set a Status:')
        .setTextInputComponent(new TextInputBuilder()
            .setCustomId('status')
            .setValue(user.nohitStatus ?? "")
            .setPlaceholder('Leave blank to remove')
            .setStyle(TextInputStyle.Short)
            .setRequired(false)
        ))
    .addLabelComponents((label) => label
        .setLabel('Set a Favorite Boss:')
        .setTextInputComponent(new TextInputBuilder()
            .setCustomId('boss')
            .setValue(user.favoriteBoss ?? "")
            .setPlaceholder('Leave blank to remove')
            .setStyle(TextInputStyle.Short)
            .setRequired(false)
        ))
    .addLabelComponents((label) => label
        .setLabel('Set a Featured Nohit (format like !lookup):')
        .setTextInputComponent(new TextInputBuilder()
            .setCustomId('nohit')
            .setValue(nohit ? `${nohit.Boss} on ${nohit.Difficulty}` : "")
            .setPlaceholder('Leave blank to remove')
            .setStyle(TextInputStyle.Short)
            .setRequired(false)
        ))
    return modal;
}





async function buildProfileComponents(guild, user, top, nohits, journeys){
    const config = await ModerationService.getConfig(guild)
    const displayName = await DiscordService.getDisplayName(user.ID, guild);
    const roles = await getRoleIcons(guild, user);
    const judge = NohitService.checkJudge(guild, user.ID);
    const description = `${user.selectedTitle ? `***${user.selectedTitle}***\n` : ""}${user.nohitStatus?.length > 0 ? user.nohitStatus.slice(0, 500) : ""}\n\n${user.favoriteBoss ? `*Favorite boss:* ***${user.favoriteBoss}***` : ""}`;
    const profilePicture = await DiscordService.getProfilePicture(user.ID, guild);
    const nohit = await NohitService.lookup(guild, user.featuredNohit);
    const nohitStats = getNohitStats(top, nohits);
    const journeyStats = await getJourneyStats(guild, user, journeys);


    const components = new ContainerBuilder()
    .setAccentColor(Number(config.getTitleColor(user.selectedTitle) ?? 0xD3D3D3))
    .addSectionComponents((section) => section
        .addTextDisplayComponents(
            (textDisplay) => textDisplay.setContent(`**__${displayName}'s Profile__** ${roles.join(" ")} ${judge ? "\n-# **__Nohit Judge__**": ""}`),
            (textDisplay) => textDisplay.setContent(`${description.length > 4 ? description : "I don't think it's actually possible for this message to show up, so if you're seeing this, congratulations! You broke something!"}`)
        )
        .setThumbnailAccessory((thumbnail) => thumbnail.setURL(profilePicture))
	)
    .addSeparatorComponents((separator) => separator);

    if (nohit) {
        const featuredNohit = await getFeaturedNohit(guild, nohit);
        components.addSectionComponents((section) => section
        .addTextDisplayComponents(
            (textDisplay) => textDisplay.setContent(`### Featured Nohit ${resolveEmoji(nohit.Verification)}`),
            (textDisplay) => textDisplay.setContent(featuredNohit)
        )
        .setThumbnailAccessory((thumbnail) => thumbnail.setURL(getThumbnailUrl(nohit.Url))))
    }
    components.addTextDisplayComponents(
        (textDisplay) => textDisplay.setContent(`### Nohit Stats`),
        (textDisplay) => textDisplay.setContent(nohitStats)
    )
    .addSeparatorComponents((separator) => separator)
    .addTextDisplayComponents((textDisplay) =>
        textDisplay.setContent(
            `### Journey Stats`
        ), (textDisplay) =>
        textDisplay.setContent(
            journeyStats
        ))
    .addSeparatorComponents((separator) => separator)
    .addSectionComponents((section) => section
		.addTextDisplayComponents((textDisplay) => textDisplay.setContent("-# Better get to nohitting!"))
		.setButtonAccessory((button) => button.setCustomId('customize').setEmoji({ name: '⚙️' }).setStyle(ButtonStyle.Secondary)
	))
    return components;
}

async function getRoleIcons(guild, user){
    const filter = Array.from((await ModerationService.getAssignableRoles(guild))).filter(e => e[0].includes(" "));
    const difficulties = Array.from((await NohitService.nohitData.getDifficulties(guild))).filter(e => !filter.some(j => j[0].includes(e[0])));
    const fails = [];
    const roles = [];
    for (const name of user.roles){
        const difficulty = NohitService.findDifficulty(guild, name)
        if (difficulty){
            roles.push(difficulty.emoji);
            continue;
        }
        const specialDifficulty = NohitService.findDifficulty(guild, name.slice(0, name.indexOf(" ")));
        if (specialDifficulty){
            const boss = NohitService.resolveBoss(guild, specialDifficulty, name.slice(name.indexOf(" ") + 1));
            if (boss){
                roles.push(boss.emoji);
                continue;
            }
        }
        roles.push('fail');
        fails.push(name);
    }
    for (const name of fails){
        let emoji;
        for (const [key, diff] of difficulties){
            const boss = diff.specialBosses?.find(e => e.textName === name);
            if (boss){
                emoji = boss.emoji;
                break;
            }
        }
        roles[roles.indexOf('fail')] = emoji;
    }

    return roles;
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

async function getFeaturedNohit(guild, nohit){
    const diff = NohitService.resolveDifficulty(guild, nohit.Difficulty);
    if (!diff){
        return "This nohit cannot be displayed!";
    }
    const section = `**[${nohit.ID}]** [**__${nohit.Boss}__**](${nohit.Url}) ${diff.emojis.join("")}
${(!nohit.UserComment || nohit.UserComment === "" || nohit.UserComment === "No user comment")
    ? "No user comment"
    : `"${nohit.UserComment}"`}`;
    return section;
}

function getThumbnailUrl(nohitUrl){
    const url = new URL(nohitUrl);
    let id;
    switch (url.hostname.replace("www.", "")){
        case 'youtu.be':
            id = url.pathname.split("/").filter(Boolean)[0];
            break;
        case 'youtube.com':
            id = url.searchParams.get('v');
            break;
        case 'bilibili.com':
        case 'b23.tv':
            return "https://terraria.wiki.gg/images/Map_Icon_Eye_of_Cthulhu_%28first_form%29.png?1b90a8"

    }
    if (!id){
        return;
    }
    return `https://img.youtube.com/vi/${id}/maxresdefault.jpg`
}

function getNohitStats(top, nohits){
    const totalPercent = Math.round(10000*top.User.T / nohits.T)/100;
    const verifiedPercent = Math.round(10000*top.User.V / nohits.V)/100;
    const trPercent = Math.ceil(100*(top.User.TR + 1) / top.Total.length);
    const vrPercent = Math.ceil(100*(top.User.VR + 1) / top.Verified.length);

    const value = `**__Submissions:__**
- **${top.User.T}** nohit${top.User.T === 1 ? '' : 's'} submitted, **${totalPercent}%** of all nohits
- **${top.User.V}** nohit${top.User.V === 1 ? '' : 's'} verified, **${verifiedPercent}%** of all verifications

**__Ranking:__**
- **${top.User.TR + 1}${getSuffix(top.User.TR + 1)}** in submissions, top **${trPercent}%** of all users
- **${top.User.VR + 1}${getSuffix(top.User.VR + 1)}** in verifications, top **${vrPercent}%** of all users`;
    return value;
}

async function getJourneyStats(guild, user, journeys){
    const nrPercent = Math.ceil(100*(journeys.User.NR + 1) / journeys.length);

    let value = '';
    if (journeys.User.N + journeys.User.S > 0){
        value += `**__Completion:__**${(journeys.User.N > 0) ? `
- **${journeys.User.N}** journey${journeys.User.N === 1 ? '' : 's'} completed` : ""}${(journeys.User.S > 0) ? `
- **${journeys.User.S}** miscellaneous journey${journeys.User.S === 1 ? '' : 's'} completed` : ""}
- Ranked **${journeys.User.NR + 1}${getSuffix(journeys.User.NR + 1)}** for journeys completed, in the top **${nrPercent}%**`
    }
    value += `\n\n**__Active Journeys:__**`;
    let submitted = [];
    let verified = [];
    for (const id of user.OwnedNohits.values()){
        const journey = await NohitService.lookupJourney(guild, id);
        const diff = NohitService.resolveDifficulty(guild, journey.Difficulty);
        if (journey.Pending + journey.V === 0 || !diff || journey.Finished || diff.base.special){
            continue;
        }

        if (journey.Completed && journey.V > 0){
            const verifPercent = Math.round(100*journey.V / diff.base.bosses.length);
            verified.push({ ver: true, p: verifPercent, journey, emoji: diff.emojis.join(" ") });
        }
        else{
            const basePercent = Math.round(100*(journey.V + journey.Pending) / diff.base.bosses.length);
            submitted.push({ ver: false, p: basePercent, journey, emoji: diff.emojis.join(" ") });
        }
    }
    if (submitted.length + verified.length === 0){
        value += "\nNone!";
    }
    else{
        submitted.sort((a, b) => b.p - a.p);
        verified.sort((a, b) => b.p - a.p);

        let counter = 0;
        for (const { ver, p, journey, emoji } of verified.concat(submitted)){
            const toAdd = `\n${emoji} \`${journey.Difficulty}\` ${p}% ${ver ? v : ":question:"}`;
            if (value.concat(toAdd).length < 1024){
                value += toAdd
            }
            counter++;
            if (counter > 4){
                break;
            }
        }
    }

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


module.exports = { buildProfileComponents, buildCustomizationModal };
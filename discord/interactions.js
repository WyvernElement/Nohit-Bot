const{MessageFlags, InteractionCollector} = require('discord.js');
const NohitService = require('../service/NohitService');
const { buildCustomizationModal, buildProfileComponents } = require('./components_v2');
const { parseForKeywords } = require("../discord/argument_util");

function messageInteractions(message, client, user){
    if (message.channelId === '512928010651828224'){
        return message.reply("what do you want")
    }

    const hi = ["hi", "hey", "hello", "hallo", ":3"];
    const wrong = ["no", "nah", "don", "not", "fals", "fake", "nu", "wrong"];
    const rude = ["die", "idiot", "hate", "fuck", "stupid", "ass", "bad"];
    const response = user.getResponse("ping",
        user.getResponse("hi"),
        message.content === `<@${client.user.id}>`,
        hi.some(e => message.content.toLowerCase().includes(e)),
        wrong.some(e => message.content.toLowerCase().includes(e)),
        rude.some(e => message.content.toLowerCase().includes(e))
    );
    if (response){
        message.reply(response);
    }
}

async function interactions(interaction, user){
    switch(interaction.customId){
        case 'customize':
            await sendCustomizePanel(interaction, user);
            break;
    }
}



// failed components popup

/*async function sendCustomizePanel(interaction, user){
    const reply = await interaction.message?.fetchReference();
    if (reply && reply.author.id != user.ID){
        return interaction.reply({ content: "You can't edit someone else's profile!", flags: MessageFlags.Ephemeral });
    }

    const components = await buildCustomizationComponents(interaction, user);
    const response = await interaction.reply({
        components: [components],
        flags: [MessageFlags.IsComponentsV2, MessageFlags.Ephemeral],
        withResponse: true
    });

    const collector = response.resource.message.createMessageComponentCollector({
    time: 60_000
    });

    collector.on('collect', async (secondInteraction) => {
        switch (secondInteraction.customId){
            case 'title':
                await changeTitle(secondInteraction, user);
                break;
        }

        const profile = reply.profileReferences;
        if (profile){
    console.log(user);
            const components = await buildProfileComponents(profile.guild, user, profile.top, profile.nohits, profile.journeys);
            
            await interaction.message.edit({
    	        components: [components],
	            flags: MessageFlags.IsComponentsV2
            })
        }
        await secondInteraction.deferUpdate();
    });
}*/

async function sendCustomizePanel(interaction, user){
    const profile = interaction.message?.profileReferences;
    
    if (!profile){
        return interaction.reply({ content: "Oops, something went wrong!", flags: MessageFlags.Ephemeral });
    }
    if (profile.user.ID != user.ID){
        return interaction.reply({ content: "You can't edit someone else's profile!", flags: MessageFlags.Ephemeral });
    }

    
    const modalId = 'submit' + interaction.id;
    const modal = await buildCustomizationModal(interaction, user, modalId);
    await interaction.showModal(modal);

    const modalCollector = new InteractionCollector(interaction.client, {
        filter: (i) => i.customId === modalId && i.user.id === interaction.user.id,
        time: 60_000,
    });

    modalCollector.on('collect', async (secondInteraction) => {
        await secondInteraction.deferUpdate();



        const failures = await customizeProfile(secondInteraction, user);

        if (failures.length > 0){
            let issues = failures.map(e => e.name);
            issues.splice(-1, 0, "or");
            if (failures.length > 2){
                issues = issues.join(", ");
            }
            else{
                issues = issues.join(" ");
            }
            const warnings = failures.map(e => e.warning.slice(0, e.warning.length - 1)).join('*" and "*');

            interaction.followUp({ content:
                `Could not resolve ${issues}.\n\nEr, I mean, "*${warnings}*"!!`,
                flags: MessageFlags.Ephemeral
            });
        }
        


        if (profile){
            const components = await buildProfileComponents(profile.guild, user, profile.top, profile.nohits, profile.journeys);
            
            await secondInteraction.editReply({
    	        components: [components],
	            flags: MessageFlags.IsComponentsV2
            })
        }
    });
}

async function customizeProfile(interaction, user){
    const values = interaction.fields.fields;

    user.selectedTitle = values.get('title').values[0] ?? user.selectedTitle;
    user.nohitStatus = values.get('status').value.trim();

    const fail = [];

    const nohitArgs = values.get('nohit').value.split(" ").filter(e => e !== "");
    if (nohitArgs.length === 0){
        user.featuredNohit = undefined;
    }
    else{
        const parsedNohit = parseForKeywords(interaction.guildId, nohitArgs);
        const nohit = await getNohitFromParsed(interaction.guildId, parsedNohit, user);

        if (nohit.ID){
            user.featuredNohit = nohit.ID;
        }
        else{
            fail.push({ name: 'featured nohit', warning: nohit });
        }
    }

    const boss = values.get('boss').value.trim();
    if (boss.length === 0){
        user.favoriteBoss = undefined;
    }
    else{
        const resolved = await NohitService.findBoss(interaction.guildId, boss);
        if (!resolved){
            fail.push({ name: 'favorite boss', warning: user.getResponse("nfb") });
        }
        else{
            user.favoriteBoss = resolved;
        }
    }

    NohitService.userData.saveUsers(interaction.guildId);

    return fail;
}

async function getNohitFromParsed(guild, parsedNohit, user){
    let nohit;
    if (parsedNohit.num){
        nohit = await NohitService.lookup(guild, parsedNohit.num);
        if (!nohit){
            return user.getResponse("lfn", "nohit");
        }
    }
    else{
        if (!parsedNohit.Diff){
            return user.getResponse("lfd");
        }
        nohit = await NohitService.lookupByBoss(guild, user.ID, parsedNohit.Diff, parsedNohit.Boss?.name);
        if (!nohit){
            if (!parsedNohit.Boss || parsedNohit.Boss.fail){
                return user.getResponse("nfb");
            }
            return user.getResponse("nfnull", "You haven't submitted anything for this boss lol");
        }
    }
    if (nohit.UserID != user.ID){
        return user.getResponse("lfu", "nohit");
    }
    return nohit;
}

module.exports = { messageInteractions, interactions }
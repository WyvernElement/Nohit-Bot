const { PermissionsBitField, MessageFlags } = require('discord.js');
const { buildHelpEmbed, pageButtons } = require("../discord/embed_builder.js");
const NohitService = require("../service/NohitService.js");

const Description = "Displays a list of commands, what they're used for, and how to use them.";

async function run(message, args, client, user){
    const embeds = await buildHelpEmbed(
        NohitService.checkJudge(message.guildId, message.author.id),
        message.member.permissions.has(PermissionsBitField.Flags.Administrator) || message.member.id === '549451313553997825' || message.member.id === '1233943368426328094',
        args[0]);
    
    let page = 0;

    const reply = await message.reply({
        embeds : [embeds[page]],
        components: [await pageButtons(page, embeds.length, 'help')]
    });

    const collector = reply.createMessageComponentCollector({time : 180 * 1000});

    collector.on("collect", async (interaction) => {
        try {
            if(interaction.user.id !== message.author.id){
                return await interaction.reply({
                    content: "You did not run this command so you cannot change pages.",
                    flags: MessageFlags.Ephemeral
                });
            }

            let nextPage = page;
            if(interaction.customId === "help:next") nextPage++;
            if(interaction.customId === "help:back") nextPage--;

            await interaction.update({
                embeds : [embeds[nextPage]],
                components: [await pageButtons(nextPage, embeds.length, 'help')]
            });
            page = nextPage;
        } catch (e) {
            console.log(e);
            try {
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp({
                        content: "Something went wrong, please try again later.",
                        flags: MessageFlags.Ephemeral
                    });
                } else {
                    await interaction.reply({
                        content: "Something went wrong, please try again later.",
                        flags: MessageFlags.Ephemeral
                    });
                }
            } catch (replyError) {
                console.log(replyError);
            }
        }
    })
    
    collector.on("end", async() => {
        await reply.edit({
            components: []
        }).catch(() => {});
    })
}

module.exports = {
    run,
    Description
}
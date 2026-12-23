require('dotenv').config();
const{Client, Events, GatewayIntentBits, PermissionsBitField, Partials, ActivityType, ChannelType, MessageType, InteractionType, MessageFlags} = require('discord.js');
const cron = require('node-cron');
const zip = require('zip-a-folder');
const fs = require("fs");
const service = require('./service/DiscordService.js');
const NohitService = require("./service/NohitService.js");
const ModerationService = require("./service/ModerationService.js");
const DiscordService = require("./service/DiscordService.js");
const { messageInteractions, interactions } = require("./discord/interactions");

for (const guildId of ModerationService.configuredGuilds()){
  NohitService.ensureGuild(guildId);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.DirectMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildMembers],
  partials: [ Partials.Channel ],
  allowedMentions: {
    parse: ['users', 'roles'],
    repliedUser : false
  }
});

client.on('clientReady', () => {
  console.log(`Logged in as ${client.user.tag}!`);
  client.user.setPresence({
    activities: [{
      name: "nohit bot message",
      type: ActivityType.Custom,
      state: "Always watching..."
    }],
    status: 'online'
  });

  cron.schedule('0 0 * * *', async () => { // Astra role toggleable color changing
    try {
      if (client.astraToggle ?? true) {
        const guild = await client.guilds.fetch('512925739012849676');
        const astraRole = await guild.roles.fetch('606430144755924992');
        const primary = Math.floor(Math.random() * (16777215 + 1));
        const secondary = Math.random() < 0.5 ? null : Math.floor(Math.random() * (16777215 + 1));
        const tertiary = Math.random() < 0.9 ? null : 0;// This is quite literally just a flag, it cannot be changed, so no need to randomize it
        if (guild.features.includes('ENHANCED_ROLE_COLORS')) {
          await astraRole.setColors({primaryColor: primary, secondaryColor: secondary, tertiaryColor: tertiary});
        } else {
          await astraRole.setColors({primaryColor: primary});
        }
      }
    }
    catch (e){
      console.log(e);
    }
  })

  cron.schedule('0 1 * * 0', async () => { // Backup saving
    const configs = await ModerationService.getConfigs();
    for (const [guild, config] of configs){
      try {
        const dir = './Data/' + guild;
        await zip.zip(dir + '/Backup', dir + '/Backup.zip');
        await DiscordService.sendFileInChannel(config.databaseBackupChannel, [{
          attachment: dir + '/Backup.zip',
          name: 'Backup.zip'
        }]);
        fs.unlinkSync(dir + '/Backup.zip');
      }catch(e){
        console.log(e);
      }
    }
  })
});

client.on("error", (err) => {
  console.error(err);
})

process.on('unhandledRejection', err => {
  console.error(err);
  process.exit(1);
})
process.on('uncaughtException', err => {
  console.error(err);
  process.exit(1);
})

let aliasConnector = new Map();

const COMMANDS = new Map();
addAlias("help", "h");
addAlias("document", ["doc"]); // Remember to enclose any alias that's longer than 1 letter in an array too!
addAlias("lookup", "l");
addAlias("random", ["rand"]);
addAlias("progress", "p");
addAlias("remaining", ["rem"]);
addAlias("timeline", "t");
addAlias("overview", "o");
addAlias("profile", ["pf"]);
addAlias("nohitstats", ["stats", "stat"]);
addAlias("submit", "s");
addAlias("queue", "q");
addAlias("aliases", "a");
addAlias("requestreview", ["rr"]);
addAlias("removerequest", ["rrr"]);
addAlias("playlist", ["pl", "addplaylist"]);
addAlias("journeycomment", ["jcommment", "jc"]);
addAlias("recomment", ["rewritecomment", "rc"]);
addAlias("lookupdq", ["ldq", "dql"]);
addAlias("catalogue", ["cat"]);
addAlias("catalogueall", ["catall"]);
addAlias("cataloguedqs", ["catdqs", "catdq"]);
addAlias("dqblacklist", ["dqb", "blacklist"]);
addAlias("veterans", "v");
addAlias("changerole", ["cr"]);
addAlias("leaderboard", ["lb"]);

const JUDGING = new Map();
addJudgeAlias("addjudge");
addJudgeAlias("removejudge");
addJudgeAlias("setjudgealiases", ["sja"]);
addJudgeAlias("judgerecomment", ["jrecomment", "jr", "jrc"]);
addJudgeAlias("review", "r");
addJudgeAlias("delete");
addJudgeAlias("ignorejourney", ["ij", "ignore"]);
addJudgeAlias("addalias", ["aa"]);
addJudgeAlias("modifyboss", ["mb"]);
addJudgeAlias("removealias", ["ra"]);
addJudgeAlias("addtitle", ["at"]);
addJudgeAlias("removetitle", ["rt"]);
addJudgeAlias("allowmodifier", ["am"]);
addJudgeAlias("togglemodifier", ["tmod"]);
addJudgeAlias("togglesubmissions", ["toggle", "ts"]);
addJudgeAlias("grantrole", ["gr"]);
addJudgeAlias("revokerole", ["rvr"]);

const ADMIN = new Map();
addAdminAlias("config");
addAdminAlias("lockcommands");
addAdminAlias("addreviewchannel", ["arc"]);
addAdminAlias("setup");
addAdminAlias("port");
addAdminAlias("astra");
addAdminAlias("createdifficulty", ["cd"]);
addAdminAlias("copydifficulty", ["cpd"]);
addAdminAlias("modifydifficulty", ["md"]);
addAdminAlias("addboss", ["ab"]);
addAdminAlias("togglemisc", ["tm"]);
addAdminAlias("remove");
addAdminAlias("associaterole", ["ar"]);
addAdminAlias("associatespecialrole", ["asr"]);
addAdminAlias("setuprolesfornohitcordtemp"); // TO REMOVE

let totalCommands = 0;
const startTime = new Date();

service.setClient(client);
client.on(Events.GuildCreate, (guild) => {
  NohitService.ensureGuild(guild.id);
});
client.on(Events.MessageCreate, async (message) => {
  try {
    if (await ModerationService.moderate(message, client)) {

      const maps = NohitService.userData.users.values();
      const userInstances = [];
      for (const map of maps) {
        const guildUser = map.get(message.author.id);
        if (guildUser) {
          userInstances.push(guildUser);
        }
      }
      if (message.channel.type === ChannelType.DM) {
        const newId = userInstances[0]?.recentGuildId;
        if (newId) {
          message.guildId = newId;
        } else {
          return await message.reply("Interact with the bot in a server to access it in DMs!");
        }
      }

      NohitService.ensureGuild(message.guildId);

      if (message.channel.type !== ChannelType.DM) {
        NohitService.userData.getUser(message.guildId, message.author.id).recentGuildId = message.guildId;
        for (const user of userInstances) {
          if (user) {
            user.recentGuildId = message.guildId;
          }
        }
      }


      const user = NohitService.userData.getUser(message.guildId, message.author.id);
      if (message.content.startsWith("!")) {
        const args = message.content.slice(1).split(" ").filter(e => e !== "");
        const commandAlias = args.shift()?.toLowerCase();
        let folderExtension = "";
        let commandName;

        if (!(await ModerationService.isConfigured(message.guildId)) && commandAlias !== "config") {
          return await message.reply("This server is not configured. Have an admin run !config to unlock everything else.");
        }

        if (JUDGING.has(commandAlias)) {
          if(message.channel.type === ChannelType.DM){
            return await message.reply("Can't use that command here, love.")
          }
          if (!NohitService.checkJudge(message.guildId, message.author.id) && !message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
            await message.reply("You're not a judge lol get outta here")
            return;
          }
          folderExtension = `judging/`;
          commandName = JUDGING.get(commandAlias);
        } else if (ADMIN.has(commandAlias)) {
          if(message.channel.type === ChannelType.DM){
            return await message.reply("Can't use that command here, love.")
          }
          const mem = message.member;
          if (!mem.permissions.has(PermissionsBitField.Flags.Administrator) && mem.id !== '549451313553997825' && mem.id !== '1233943368426328094') {
            return;
          }
          folderExtension = `admin/`;
          commandName = ADMIN.get(commandAlias);
        } else if (COMMANDS.has(commandAlias)) {
          commandName = COMMANDS.get(commandAlias);
        } else {
          try {
            await require(`./commands/joke/master.js`)[commandAlias](message, args, client, user);
            return;
          } catch (err) {
          }
        }
        if (await ModerationService.manageCommands(message, client, commandName, folderExtension)) {
          try {
            const command = require(`./commands/${folderExtension}${commandName}.js`);
            await command.run(message, args, client, user);
            totalCommands++;
          } catch (err) {
            console.log(err);
          }
        }
      }

      if (message.mentions.has(client.user, {ignoreEveryone: true}) && !message.reference && message.type !== MessageType.Reply) {
        await messageInteractions(message, client, user);
      }
    }
  }
  catch (e){
    console.log(e);
    await message.reply("Something went wrong and I don't know what. Try again later.");
  }
});

client.on(Events.InteractionCreate, async (interaction) =>{
  try {
    if (interaction.type !== InteractionType.MessageComponent) {
      return;
    }


    const maps = NohitService.userData.users.values();
    const userInstances = [];
    for (const map of maps) {
      userInstances.push(map.get(interaction.user.id));
    }
    if (interaction.channel.type === ChannelType.DM) {
      const newId = userInstances[0]?.recentGuildId;
      if (newId) {
        interaction.guildId = newId;
      } else {
        return await interaction.reply({
          content: "Interact with the bot in a server to access it in DMs!",
          flags: MessageFlags.Ephemeral
        });
      }
    } else {
      NohitService.userData.getUser(interaction.guildId, interaction.user.id).recentGuildId = interaction.guildId;
      for (const user of userInstances) {
        if (user) {
          user.recentGuildId = interaction.guildId;
        }
      }
    }

    const user = NohitService.userData.getUser(interaction.guildId, interaction.user.id);
    await interactions(interaction, user);
  }
  catch (e){
    console.log(e);
    return await interaction.reply({
      content: "Something went wrong, please try again later."
    })
  }
})

client.on(Events.Error, (error) => {
  console.error('Client encountered error:', error);
});

function addAlias(command, aliases){
  COMMANDS.set(command, command);
  if(aliases !== undefined){
    for(const alias of aliases){
      COMMANDS.set(alias, command);
    }
  }
  aliasConnector.set(command, aliases);
}

function addJudgeAlias(command, aliases){
  JUDGING.set(command, command);
  if(aliases !== undefined){
    for(const alias of aliases){
      JUDGING.set(alias, command);
    }
  }
  aliasConnector.set(command, aliases);
}

function addAdminAlias(command, aliases){
  ADMIN.set(command, command);
  if(aliases !== undefined){
    for(const alias of aliases){
      ADMIN.set(alias, command);
    }
  }
  aliasConnector.set(command, aliases);
}

function getCommands(){
  return totalCommands;
}

function getAliases(key){
  return aliasConnector.get(key);
}

client.login(process.env.DISCORD_TOKEN).catch((err) => {
  console.error('Failed to log in:', err.message);
  process.exit(1);
});

module.exports = {
  getCommands,
  getAliases,
  startTime
}

const JsonUserDataAccess = require("../dataaccess/JsonUserDataAccess");
const JsonConfigDataAccess = require("../dataaccess/JsonConfigDataAccess");
const { ServerConfig } = require("../objects/ServerConfig");
const { PermissionsBitField, ChannelType, MessageType } = require('discord.js');

class ModerationService{

    constructor(
        userData = new JsonUserDataAccess(),
        configData = new JsonConfigDataAccess()
    ) {
        this.userData = userData;
        this.configData = configData;
    }

    async configure(guildId, submissionChannel, submissionLogChannel, journeyLogChannel, botCommandsChannel, nohitQueueChannel, databaseBackupChannel, currentJudgesMessage, journeyQueueMessage, rrQueueMessage){
        let config = await this.configData.getConfig(guildId);
        if(!config){
            config = new ServerConfig(guildId, submissionChannel, submissionLogChannel, journeyLogChannel, botCommandsChannel, nohitQueueChannel, databaseBackupChannel, currentJudgesMessage, journeyQueueMessage, rrQueueMessage);
        }
        else{
            config.reconfigure(submissionChannel, submissionLogChannel, journeyLogChannel, botCommandsChannel, nohitQueueChannel, databaseBackupChannel, currentJudgesMessage, journeyQueueMessage, rrQueueMessage);
        }
        await this.configData.setConfig(guildId, config);
    }

    async isConfigured(guildId){
        return await this.configData.hasConfig(guildId);
    }

    async getConfig(guildId){
        return await this.configData.getConfig(guildId);
    }

    async moderate(message, client){

        if (message.type === MessageType.ChannelPinnedMessage && message.author.id === client.user.id){
            message.delete();
            return false;
        }

        const config = await this.getConfig(message.guildId);
        if (config?.submissionChannel === message.channelId && message.author.id !== client.user.id && !message.content.startsWith("!s")){
            message.delete();
            return false;
        }

        if (message.author.bot){
            return false;
        }

        return true;
    }

    async manageCommands(message, client, command, folder){
        if (!command){
            return false;
        }
        
        const special = folder === "admin/" || folder === "judging/"
        if ((message.channel.type === ChannelType.DM && special)){
            message.reply("This command cannot be used in DMs.");
            return false;
        }
        
        const config = await this.getConfig(message.guildId);
        if (!config){
            if (folder === "admin/"){
                return true;
            }
            message.reply("This server is not set up yet. An admin needs to run `!config` first.");
            return false;
        }

        if (config.commandLock && !message.member?.permissions.has(PermissionsBitField.Flags.Administrator) && !this.userData.getJudge(message.guildId, message.member?.id) && message.author.id != '549451313553997825' && message.author.id != '1233943368426328094'){
            return false;
        }

        if (config.submissionChannel !== message.channel.id && command === "submit"){
            message.reply(`This command can only be used in <#${config.submissionChannel}>!`);
            return false;
        }

        const locks = [
            "progress",
            "timeline",
            "overview",
            "catalogue",
            "catalogueall",
            "cataloguedqs",
            "leaderboard",
            "help",
            "nohitstats",
            "random",
            "remaining",
            "requestreview",
            "removerequest"
        ]
        if (config?.botCommandsChannel !== message.channelId && message.channel.type != ChannelType.DM && !config?.getReviews().map(e => e.ID).includes(message.channelId) && locks.includes(command)){
            message.reply(`This command can only be used in <#${config.botCommandsChannel}>!`);
            return false;
        }

        return true;
    }

    async toggleAllSubmissions(guildId){
        const config = await this.getConfig(guildId);
        config.toggleSubmissions();
        await this.configData.setConfig(guildId, config);
        return config.submissionsAllowed;
    }

    async getSubmissionsAllowed(guildId){
        const config = await this.getConfig(guildId);
        return config.submissionsAllowed;
    }

    async lockCommands(guildId, bool){
        const config = await this.getConfig(guildId);
        config.lockCommands(bool);
        await this.configData.setConfig(guildId, config);
        return config.commandLock;
    }

    async getReview(guildId, bias){
        const config = await this.getConfig(guildId);
        return config.getReview(bias);
    }

    async getReviewExact(guildId, bias){
        const config = await this.getConfig(guildId);
        return config.getReviewExact(bias);
    }

    async getConfigs(){
        return await this.configData.getConfigs();
    }

    async addReviewChannel(guildId, bias, reviewChannel, queueMessageId, rrMessageId){
        const config = await this.getConfig(guildId);
        config.addReviewChannel(bias, reviewChannel, queueMessageId, rrMessageId);
        await this.configData.setConfig(guildId, config);
    }

    async removeReviewChannel(guildId, bias){
        const config = await this.getConfig(guildId);
        config.removeReviewChannel(bias);
        await this.configData.setConfig(guildId, config);
    }

    async addAssignableRole(guildId, difficulty, role, display){
        const config = await this.getConfig(guildId);
        config.allowRoles(difficulty, role, display);
        await this.configData.setConfig(guildId, config);
    }

    async getAssignableRoles(guildId){
        const config = await this.getConfig(guildId);
        return config.assignableRoles;
    }

    async isSetupImported(guildId){
        const config = await this.getConfig(guildId);
        return !!config?.setupImported;
    }

    async markSetupImported(guildId){
        const config = await this.getConfig(guildId);
        config.setupImported = true;
        await this.configData.setConfig(guildId, config);
    }

    async roleExists(guildId, role){
        const roles = await this.getAssignableRoles(guildId);
        return roles.has(role);
    }

    async getUser(guildId, userId){
        const user = await this.userData.getUser(guildId, userId);
        return user;
    }

    async checkUserRole(guildId, userId, role){
        const user = this.userData.getUser(guildId, userId);
        return user.hasRole(role);
    }

    async grantUserRole(guildId, userId, role){
        if (!role){
            return false;
        }
        if(!(await this.roleExists(guildId, role))){
            return false;
        }
        const user = this.userData.getUser(guildId, userId);
        if (!Array.isArray(user.roles)){
            user.roles = [];
        }
        const success = user.addRole(role);
        if (success){
            await this.userData.updateUser(guildId, userId, user);
        }
        return success;
    }

    async revokeUserRole(guildId, userId, role){
        if (!role){
            return false;
        }
        if(!(await this.roleExists(guildId, role))){
            return false;
        }
        const user = this.userData.getUser(guildId, userId);
        if (!Array.isArray(user.roles)){
            user.roles = [];
        }
        const removed = user.hasRole(role);
        user.removeRole(role);
        await this.userData.updateUser(guildId, userId, user);
        return removed;
    }

    configuredGuilds(){
        return this.configData.configuredGuilds();
    }

}
const moderation = new ModerationService();
module.exports = moderation;
module.exports.ModerationService = ModerationService;
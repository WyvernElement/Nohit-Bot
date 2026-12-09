require("discord.js");

class DiscordService{

    constructor(){
        this.client = null;
    }

    setClient(client){
        this.client = client;
    }

    async getMember(userId){
        return await this.client.users.fetch(userId);
    }

    async getDM(userId){
        const member = await this.getMember(userId);
        return await member.createDM();
    }

    async getDisplayName(userId, guildId){
        /*const guild = await this.client.guilds.fetch(guildId);
        const member = await guild.members.fetch(userId);*/
        const member = await this.client.users.fetch(userId);
        return member.nickname ?? member.displayName;
    }

    async getProfilePicture(userId, guildId){
        /*const guild = await this.client.guilds.fetch(guildId);
        const member = await guild.members.fetch(userId);*/
        const member = await this.client.users.fetch(userId);
        return member.displayAvatarURL({dynamic: true});
    }

    async sendMessageInChannel(message, channelId, embed){
        const channel = await this.client.channels.fetch(channelId);
        return await channel.send({
            content: message,
            embeds: embed
        });
    }

    async editMessage(message, newMessage){
        await message.edit(newMessage);
    }

    async findDirectMessage(userId, content){
        const channel = await this.getDM(userId);
        const messages = await channel.messages.fetch({ limit: 100, cache: false });
        const msg = messages.find((msg) => msg.content.includes(content));
        return msg;
    }


    async deleteMessageInChannel(channelId, messageId){
        const channel = await this.client.channels.fetch(channelId);
        const message = await channel.messages.fetch(messageId);
        await message.delete();
    }

    async editMessageInChannel(channelId, messageId, edit){
        const channel = await this.client.channels.fetch(channelId);
        const message = await channel.messages.fetch(messageId);
        return message.edit(edit);
    }

    async setRole(guildId, userId, roleId){
        const guild = await this.client.guilds.fetch(guildId);
        const user = await guild.members.fetch(userId);
        const role = await guild.roles.fetch(roleId);
        if(!user.roles.cache.has(roleId)){
            await user.roles.add(role);
        }
    }

    async removeRole(guildId, userId, roleId){
        const guild = await this.client.guilds.fetch(guildId);
        const user = await guild.members.fetch(userId);
        const role = await guild.roles.fetch(roleId);
        if(user.roles.cache.has(roleId)){
            await user.roles.add(role);
        }
    }

    async displayRole(guildId, user, difficulty, rolesList){
        const guild = await this.client.guilds.fetch(guildId);
        const displayRole = rolesList.get(difficulty).display;
        const baseRole = rolesList.get(difficulty).base;

        await this.removeRole(guildId, user.ID, baseRole);
        await this.setRole(guildId, user.ID, displayRole);

        for(const role of user.roles){
            const displayRole = rolesList.get(role).display;
            const baseRole = rolesList.get(role).base;
            if(role !== difficulty){
                await this.removeRole(guildId, user.ID, displayRole);
                await this.setRole(guildId, user.ID, baseRole);
            }
            else{
                await this.removeRole(guildId, user.ID, baseRole);
                await this.setRole(guildId, user.ID, displayRole);
            }
        }


    }
}
module.exports = new DiscordService();
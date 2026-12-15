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

    async getProfilePicture(userId, guildId, size){
        /*const guild = await this.client.guilds.fetch(guildId);
        const member = await guild.members.fetch(userId);*/
        const member = await this.client.users.fetch(userId);
        return member.displayAvatarURL({dynamic: true, size: size});
    }

    async sendMessageInChannel(message, channelId, embed){
        const channel = await this.client.channels.fetch(channelId);
        return await channel.send({
            content: message,
            embeds: embed
        });
    }

    async sendFileInChannel(channelId, file){
        const channel = await this.client.channels.fetch(channelId);
        return await channel.send({
            files: file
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
            await user.roles.remove(role);
        }
    }

    async displayRole(guildId, user, difficulty, rolesList){
        const selected = rolesList?.get(difficulty);
        if (!selected){
            return false;
        }

        await this.removeRole(guildId, user.ID, selected.base);
        await this.setRole(guildId, user.ID, selected.display);

        for (const role of user.roles ?? []){
            const entry = rolesList.get(role);
            if (!entry){
                continue;
            }
            if (role !== difficulty){
                await this.removeRole(guildId, user.ID, entry.display);
                await this.setRole(guildId, user.ID, entry.base);
            }
            else{
                await this.removeRole(guildId, user.ID, entry.base);
                await this.setRole(guildId, user.ID, entry.display);
            }
        }
        return true;
    }
}
module.exports = new DiscordService();
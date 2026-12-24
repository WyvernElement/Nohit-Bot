
const LanguageDataAccess = require("../dataaccess/LanguageDataAccess");

class User{
    ID;
    OwnedNohits = new Map();
    Language = "English";
    ResponseTable = new Map();
    recentGuildId;
    roles = [];
    featuredNohit;
    selectedTitle;
    nohitTitles = []//{ name: "Aspirant", color: "0xD3D3D3" };
    nohitStatus;
    favoriteBoss;
    archiveOptOut = false;
    archiveBlacklist = new Map();

    constructor(id){
        this.ID = id
    }
    
    async addJourney(difficulty, id){
        this.OwnedNohits.set(difficulty, id);
    }


    // HOW TO USE THIS:
    // "key" represents the first half of the json key-value pair. For example, "lf".
    // "iterator" represents the second half. It is basically a discriminator.
    // The "increment" function is included for convenience; essentially, it can be used to allow you to give a different response every time the bot is called.
    // "args" allows you to pass stuff into the response.
    // 
    // TO ADD RESPONSES:
    // Go to the "Languages" folder, and go to english or whatever. Then, add a kvp where the key is your desired "key" + "iterator".
    // By default, there is no "lf0", just type "lf". Additionally, if you have no special logic, that's all you need to do.
    // If you have special logic such as an incrementor, it is NOT necessary to add a separate response for every increment.
    // By default, if you pass in "lf4" as a key and no lf4 key exists in your language pack, it will search for a key with a lesser discriminator (like lf3) until it finds one or goes negative.



    getResponse(key, ...args){
        const iteration = this.responseBehavior(key, args);
        return LanguageDataAccess.getResponse(this.Language, key, iteration.value, iteration.args, key === "ping") ?? LanguageDataAccess.getResponse("English", key, iteration.value, iteration.args, key === "ping");
    }

    addRole(role){
        if(!this.hasRole(role)) {
            this.roles.push(role);
            return true;
        }
        return false;
    }

    removeRole(role){
        this.roles = this.roles.filter(r => r !== role);
    }

    hasRole(role){
        return this.roles.includes(role);
    }

    addBlacklist(key, value){
        if (this.archiveBlacklist.has(key)){
            this.archiveBlacklist.delete(key);
            return false;
        }
        else{
            this.archiveBlacklist.set(key, value);
            return true;
        }
    }

    responseBehavior(key, args){
        let value = this.ResponseTable.get(key) ?? 0;
        let transArgs = args;
        switch (key)
        {
            case "lfn":
            case "nfb":
            case "lfu":
                value = this.random(6);
                break;
            case "lfd":
                value = this.random(10);
                break;
            case "lfsnarky":
            case "catfnull":
            case "dqfnull":
                value = this.random(3);
                break;
            case "nfnull":
            case "jfnull":
                value = this.random(2);
                break

            case "buh":
                value = this.increment(value, 13);
                transArgs = [13 - value];
                break;

            case "ping":
                value = this.increment(value, Infinity);
                if (args[4]){
                    value = 1000;
                }
                if (value < 3){
                    if (value === 2){
                        value = args[1] ? 5 : this.random(2) + 2;
                    }
                }
                else{
                    if (value < 5){
                        value = args[1] ? 7 : 6;
                    }
                    else if (args[2]){
                        value = 9;
                    }
                    else if (value === 6){
                        value = 7;
                    }
                    else if (value === 8 && args[3]){
                        value = 31;
                    }
                    else if (value === 7 || value === 8){
                        value = 10;
                    }
                    else if (value > 24 && value < 30 && args[3]){
                        value = 31;
                    }
                    else if (value === 31){
                        value++;
                    }
                }
                break;
            case "hi":
                value = this.random(4);
                break;

            default:
                break;
        }
        this.ResponseTable.set(key, value);
        return { value, args: transArgs };
    }

    increment(val, max){
        if (val === undefined){
            val = 0;
        }
        else if (val < max){
            val++;
        }
        return val;
    }

    random(max){ // inclusive - 0 based
        return Math.floor(Math.random()*max) + 1;
    }

    /*random(min, max){ // inclusive
        return Math.floor(Math.random()*(max - min)) + min + 1;
    }*/
}
module.exports = {User};

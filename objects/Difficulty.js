class Difficulty{

    name;
    isModifier;
    bosses;
    specialBosses;
    special;
    isSubmittable;
    roleID;
    displayRoleID;
    bias;

    constructor(name, abbreviation, isModifier, bias){
        this.name = name;
        this.isModifier = isModifier;
        this.abbreviation = abbreviation;
        this.bosses = [];
        this.specialBosses = [];
        this.special = false;
        this.isSubmittable = true;
        this.allowedModifiers = [];
        this.bias = bias;
    }

    toggleSpecial(override){
        this.special = override ?? !this.special;
    }
    
    copyAdd(other){
        if(!this.isModifier){
            for(const boss of other.bosses){
                if(!this.hasBoss(boss)){
                    this.addBoss(boss);
                }
            }
            for(const modifier of other.allowedModifiers){
                if(!this.allowsModifier(modifier)){
                    this.addModifier(modifier);
                }
            }
        }
    }
    
    addBoss(boss){
        if(!this.isModifier){
            this.bosses.push(boss);
            return true;
        }
        return false;
    }

    hasBoss(name){
        return this.bosses.some(boss => boss.name === name);
    }

    addSpecialBoss(boss){
        if(!this.isModifier){
            this.specialBosses.push(boss);
            return true;
        }
        return false;
    }

    hasSpecialBoss(name){
        return this.bosses.some(boss => boss.name === name);
    }

    removeBoss(name){
        let index = this.bosses.indexOf(name);
        if (index != -1){
            this.bosses.splice(index, 1);
        }
        else{
            index = this.specialBosses.indexOf(name);
            if (index === -1){
                return false;
            }
            this.specialBosses.splice(index, 1);
        }
        return true;
    }

    addModifier(modifier){
        if(!this.isModifier){
            this.allowedModifiers.push(modifier);
            return true;
        }
        return false;
    }

    allowsModifier(modifier){
        if(!this.isModifier){
            return this.allowedModifiers.includes(modifier);
        }
        return false;
    }

    setRoles(id, displayId){
        this.roleID = id;
        this.displayRoleID = displayId;
    }
}
module.exports = {Difficulty}
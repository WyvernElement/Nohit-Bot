const fs = require("fs");
const path = require("path");

const SNOWFLAKE_JSON = /(:\s*)(\d{16,})(\s*[,}\]])/g;

function tmpPath(filePath){
    return `${filePath}.tmp`;
}

function bakPath(filePath){
    return `${filePath}.bak`;
}

function isReadableJson(filePath){
    try{
        const rawJson = fs.readFileSync(filePath, "utf-8");
        JSON.parse(rawJson.replace(SNOWFLAKE_JSON, '$1"$2"$3'));
        return true;
    }
    catch{
        return false;
    }
}

function writeAndFlush(filePath, contents){
    const fd = fs.openSync(filePath, "w");
    try{
        fs.writeFileSync(fd, contents);
        fs.fsyncSync(fd);
    }
    finally{
        fs.closeSync(fd);
    }
}

function writeJsonAtomic(filePath, contents){
    const directory = path.dirname(filePath);
    fs.mkdirSync(directory, { recursive: true });

    const tempFile = tmpPath(filePath);
    const backupFile = bakPath(filePath);
    writeAndFlush(tempFile, contents);

    const hadLiveFile = fs.existsSync(filePath);
    if (hadLiveFile){
        if (fs.existsSync(backupFile)){
            fs.unlinkSync(backupFile);
        }
        fs.renameSync(filePath, backupFile);
    }

    try{
        fs.renameSync(tempFile, filePath);
    }
    catch(err){
        if (hadLiveFile && !fs.existsSync(filePath) && fs.existsSync(backupFile)){
            fs.renameSync(backupFile, filePath);
        }
        throw err;
    }

    if (fs.existsSync(backupFile)){
        try{
            fs.unlinkSync(backupFile);
        }
        catch{
            // A leftover .bak is safe; the live file is already the new contents.
        }
    }
}

function recoverJsonFile(filePath){
    if (fs.existsSync(filePath)){
        return filePath;
    }

    const tempFile = tmpPath(filePath);
    const backupFile = bakPath(filePath);
    if (fs.existsSync(tempFile) && isReadableJson(tempFile)){
        fs.renameSync(tempFile, filePath);
        return filePath;
    }
    if (fs.existsSync(backupFile) && isReadableJson(backupFile)){
        fs.renameSync(backupFile, filePath);
        return filePath;
    }
    return filePath;
}

module.exports = {
    writeJsonAtomic,
    recoverJsonFile
};

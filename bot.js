require("dotenv").config();

const settings = require('./utils/guildSettings');
const DEFAULT_MIN_ACCOUNT_AGE_HOURS = 48;
const fs = require('node:fs');
const path = require('node:path');
const { Client, GatewayIntentBits, Collection, Events, MessageFlags } = require("discord.js");

const client = new Client({ // Declaring intents
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent, // Needed to read message content
        GatewayIntentBits.GuildMembers,   // Needed for join/nickname events
    ],
});
client.commands = new Collection();

const QUARANTINE_CHANNEL_ID = '784132954988871681';

// ---------- Command loader ----------
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    if ('data' in command && 'execute' in command) {
        client.commands.set(command.data.name, command);
    } else {
        console.log(`The command at ${filePath} is missing a required "data" or "execute" property.`);
    }
}

client.once(Events.ClientReady, () => { // Online check on console
    console.log(`I'M ALIVE`);
});

// ---------- Helpers ----------
const inviteCounter = new Map();
const forbidden = ["nigger", "nigga", "retard", "retarded", "coon", "terrorist", "spic", "chink", "faggot", "fag", "notAnge"];

function isForbidden(name) {
    if (!name) return false;
    const lower = name.toLowerCase();
    return forbidden.some(word => lower.includes(word.toLowerCase()));
}

function logToQuarantine(text) {
    const channel = client.channels.cache.get(QUARANTINE_CHANNEL_ID);
    if (channel) channel.send(text).catch(console.error);
}

// ---------- Invite spam check ----------
client.on(Events.MessageCreate, msg => {
    if (!msg.guild || !msg.member || msg.author.bot) return;

    const content = msg.content.toLowerCase();
    const hasInvite = content.includes("discord.gg") || content.includes("discord.com/invite") || content.includes("dsc.gg");
    if (!hasInvite) return;

    // Users with the 'Hall Monitors' role are allowed to post invites
    if (msg.member.roles.cache.some(role => role.name === 'Hall Monitors')) return;

    msg.delete().catch(console.error);
    const user = msg.author.tag;
    console.log(`Invite Deleted ${user}`);
    console.log(`Message contents: ${msg.content}`);

    const count = (inviteCounter.get(user) ?? 0) + 1;

    if (count >= 10) {
        msg.member.ban({ deleteMessageSeconds: 7 * 24 * 60 * 60, reason: 'Invite spam' })
            .catch(console.error);
        logToQuarantine(`**${user} has been banned.**`);
        inviteCounter.delete(user);
        return;
    }

    if (count === 5) {
        logToQuarantine(`Possible spammer: ${user}`);
    }

    inviteCounter.set(user, count);
});

// ---------- Slash commands ----------
client.on(Events.InteractionCreate, async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const command = interaction.client.commands.get(interaction.commandName);
    if (!command) {
        console.error(`No command matching ${interaction.commandName} was found.`);
        return;
    }

    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(error);
        const payload = { content: 'There was an error while executing this command.', flags: MessageFlags.Ephemeral };
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp(payload).catch(console.error);
        } else {
            await interaction.reply(payload).catch(console.error);
        }
    }
});

// ---------- New member: account age + username check ----------
client.on(Events.GuildMemberAdd, async member => {
    if (member.user.bot) return;

    // Account age check
    const minHours = settings.get(member.guild.id).minAccountAgeHours ?? DEFAULT_MIN_ACCOUNT_AGE_HOURS;
    const ageHours = (Date.now() - member.user.createdTimestamp) / 3600000;
    console.log(`[AccountAge] ${member.user.tag} (${member.id}) joined. Account age: ${ageHours.toFixed(1)}h, limit: ${minHours}h`);

    if (minHours > 0 && ageHours < minHours) {
        console.log(`[AccountAge] -> TOO NEW, banning ${member.user.tag}`);

        await member.send(
            `You have been banned. If you think this is a mistake, please submit an appeal: https://forms.gle/U2HYV8H55HYV8gFs5.`
        ).catch(() => {}); // DMs may be closed

        try {
            await member.ban({ reason: `Account too new (${ageHours.toFixed(1)}h old, minimum ${minHours}h)` });
            console.log(`[AccountAge] -> Banned ${member.user.tag}`);
            logToQuarantine(`Banned **${member.user.tag}** (ID: ${member.id}) - account only ${ageHours.toFixed(1)}h old.`);
        } catch (err) {
            console.error(`[AccountAge] -> Failed to ban ${member.user.tag}:`, err);
        }
        return;
    }

    console.log(`[AccountAge] -> Passed`);

    // Forbidden username check
    if (isForbidden(member.displayName)) {
        console.log(`[NameCheck] ${member.user.tag} joined with a forbidden name: ${member.displayName}`);
        member.setNickname('Change your username').catch(console.error);
    }
});

// ---------- Nickname change check ----------
client.on(Events.GuildMemberUpdate, async (oldMember, newMember) => {
    if (newMember.user.bot) return;
    if (!newMember.nickname) return; // only care about members with a nickname set

    if (isForbidden(newMember.nickname)) {
        console.log(`[NameCheck] ${newMember.user.tag} (${newMember.id}) changed nickname to a forbidden name: ${newMember.nickname}`);

        try {
            await newMember.setNickname('Change your username', 'Forbidden nickname');
            logToQuarantine(`Reset forbidden nickname for **${newMember.user.tag}** (ID: ${newMember.id}).`);
        } catch (err) {
            console.error(`[NameCheck] Failed to reset nickname for ${newMember.user.tag}:`, err);
        }
    }
});

client.login(process.env.TOKEN);
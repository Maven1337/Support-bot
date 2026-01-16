// Environment-based configuration
const config = {
    token: process.env.BOT_TOKEN || require('./config.json').token,
    config_principais: {
        cargo_staff: process.env.STAFF_ROLE_ID || '1461418326424162371',
        channel_logs: process.env.LOGS_CHANNEL_ID || '1208813927069384795',
        channel_avaliation: process.env.AVALIATION_CHANNEL_ID || '1208814010468671508',
        category_ticket: process.env.USER_CATEGORY_ID || '1439562322082267157',
        staff_category: process.env.STAFF_CATEGORY_ID || '1461454937077841980',
        ticket_panel_channel: process.env.TICKET_PANEL_CHANNEL_ID || '1451241191793234041',
        staff_command_channel: process.env.STAFF_COMMAND_CHANNEL_ID || '1461324209945968864'
    }
};

module.exports = config;
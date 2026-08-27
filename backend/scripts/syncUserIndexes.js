const mongoose = require('mongoose');
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const User = require('../src/model/user');

async function main() {
    try {
        await mongoose.connect(process.env.MONGO_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
        console.log('Connected to MongoDB');
        await User.syncIndexes();
        console.log('Indexes synced for User model');
        process.exit(0);
    } catch (err) {
        console.error('Error syncing indexes:', err);
        process.exit(1);
    }
}

main();

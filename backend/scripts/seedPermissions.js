const mongoose = require('mongoose');
const Permission = require('../src/model/permissions');
dotenv = require('dotenv');
dotenv.config();

// Entities in your system
const entities = ['brand', 'category', 'group', 'mastercontent', 'product', 'review',
    'secondhandproduct', 'service', 'servicecategory', 'servicesubcategory', 'stockadjustment',
    'subcategory', 'uom', 'user', 'vendor'];
// Actions for each entity
const actions = ['create', 'read', 'update', 'delete'];

async function seedPermissions() {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGO_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });
        console.log('MongoDB connected');

        // Clear existing permissions
        await Permission.deleteMany({});
        console.log('Existing permissions cleared');

        const perms = [];

        entities.forEach(entity => {
            actions.forEach(action => {
                perms.push({
                    code: `${entity}_${action}`,
                    description: `Can ${action} ${entity}`
                });
            });
        });

        await Permission.insertMany(perms);
        console.log(`Seeded ${perms.length} permissions successfully`);

        mongoose.disconnect();
    } catch (err) {
        console.error('Error seeding permissions:', err);
        mongoose.disconnect();
    }
}

// Run the seed function
seedPermissions();

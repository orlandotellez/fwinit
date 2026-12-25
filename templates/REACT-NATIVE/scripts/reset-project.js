#!/usr/bin/env node

/**
 * Reinicia la app a un estado vacío: mueve (o elimina) la carpeta `app/` y
 * crea un layout con Stack y un index mínimo.
 */
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const root = process.cwd();
const appDir = path.join(root, 'app');
const exampleDir = path.join(root, 'app-example');

const indexContent = `import { StyleSheet, Text, View } from 'react-native';

export default function Index() {
  return (
    <View style={styles.container}>
      <Text>Edit app/index.tsx to edit this screen.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
`;

const layoutContent = `import { Stack } from 'expo-router';

export default function RootLayout() {
  return <Stack />;
}
`;

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

async function reset(userInput) {
  try {
    if (fs.existsSync(appDir)) {
      if (userInput === 'y') {
        if (fs.existsSync(exampleDir)) {
          await fs.promises.rm(exampleDir, { recursive: true, force: true });
        }
        await fs.promises.mkdir(exampleDir, { recursive: true });
        await fs.promises.rename(appDir, path.join(exampleDir, 'app'));
        console.log('➡️  /app moved to /app-example/app.');
      } else {
        await fs.promises.rm(appDir, { recursive: true, force: true });
        console.log('❌ /app deleted.');
      }
    }

    await fs.promises.mkdir(appDir, { recursive: true });
    await fs.promises.writeFile(path.join(appDir, '_layout.tsx'), layoutContent);
    await fs.promises.writeFile(path.join(appDir, 'index.tsx'), indexContent);
    console.log('📄 app/_layout.tsx and app/index.tsx created.');
    console.log('\n✅ Project reset complete. Run `npm start` to start the app.');
  } catch (error) {
    console.error(`❌ Error during reset: ${error.message}`);
  }
}

rl.question(
  'Move the current app/ folder to app-example/ instead of deleting it? (Y/n): ',
  (answer) => {
    const userInput = answer.trim().toLowerCase() || 'y';
    if (userInput === 'y' || userInput === 'n') {
      reset(userInput).finally(() => rl.close());
    } else {
      console.log('❌ Invalid input. Please enter Y or N.');
      rl.close();
    }
  }
);

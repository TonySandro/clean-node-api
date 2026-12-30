import eslint from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import tseslint from 'typescript-eslint'

export default defineConfig(
  globalIgnores(['dist/', 'coverage/']),
  {
    files: ['src/**/*.ts'],
    extends: [eslint.configs.recommended, tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        // tsconfig.json excludes the test files, so lint uses its own project.
        project: './tsconfig.eslint.json',
        tsconfigRootDir: import.meta.dirname
      }
    },
    rules: {
      // HTTP bodies, validation inputs and Mongo documents are typed `any`, and
      // `strict` is off, so these rules would flag most of the boundary code.
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      // `async` without `await` is deliberate here: it matches the Promise
      // interface being implemented and turns a sync throw into a rejection.
      '@typescript-eslint/require-await': 'off'
    }
  },
  {
    files: ['src/**/*.spec.ts', 'src/**/*.test.ts'],
    rules: {
      // Stubs spell out the full signature of the interface they implement.
      '@typescript-eslint/no-unused-vars': ['error', { args: 'none' }]
    }
  }
)

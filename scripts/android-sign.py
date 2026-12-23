"""Configura la firma release de Android en el proyecto generado por `expo prebuild`.
Lee CIE11_* de android/gradle.properties (que escribe el workflow)."""
p = 'android/app/build.gradle'
s = open(p, encoding='utf8').read()
release = '''    signingConfigs {
        release {
            storeFile file(project.property('CIE11_STORE_FILE'))
            storePassword project.property('CIE11_STORE_PASSWORD')
            keyAlias project.property('CIE11_KEY_ALIAS')
            keyPassword project.property('CIE11_KEY_PASSWORD')
        }
'''
assert '    signingConfigs {\n' in s, 'no se encontró signingConfigs'
s = s.replace('    signingConfigs {\n', release, 1)
i = s.index('buildTypes {')
j = s.index('release {', i)
k = s.index('signingConfig ', j)
s = s[:k] + 'signingConfig signingConfigs.release' + s[s.index('\n', k):]
open(p, 'w', encoding='utf8').write(s)
print('Firma release configurada')

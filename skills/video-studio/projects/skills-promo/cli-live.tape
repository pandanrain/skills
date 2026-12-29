# Real live CLI capture of Video Studio (doctor + single-scene build with cover export)
Output "cli-live.mp4"

Set Shell "zsh"
Set FontSize 18
Set Width 1100
Set Height 620
Set Padding 22
Set Theme "TokyoNight"
Set Framerate 30
Set TypingSpeed 35ms

Hide
Type "cd ../.."
Enter
Type 'export PS1="$ "'
Enter
Type 'export PATH="$HOME/.local/bin:$PATH"'
Enter
Type "clear"
Enter
Sleep 400ms
Show

Sleep 300ms
Type "npm run doctor"
Sleep 250ms
Enter
Sleep 2.6s

Type "npm run build:video -- starter-demo --scene outro --cover --skip-capture --skip-tts --no-verify"
Sleep 300ms
Enter
Sleep 11s

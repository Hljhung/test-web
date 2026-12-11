#include <stdio.h>
int main(void){
    char s[32];
    if(scanf("%s",s)!=1) return 0;
    int cnt[10]={0},seen[10]={0},ord[10],k=0;
    for(int i=0;s[i];i++){
        int d=s[i]-'0';
        if(d!=2&&d!=3&&d!=5&&d!=7) continue;
        if(!seen[d]){ seen[d]=1; ord[k++]=d; }
        cnt[d]++;
    }
    for(int i=0;i<k;i++) printf("%d %d\n",ord[i],cnt[ord[i]]);
    return 0;
}

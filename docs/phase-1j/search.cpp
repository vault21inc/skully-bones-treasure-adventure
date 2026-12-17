// Offline 12×12 candidate search. Check small islands first and stop counting
// when a change cannot improve the current layout.
#include <algorithm>
#include <array>
#include <iostream>
#include <random>
#include <vector>
#include <string>
using namespace std;
array<int,144> grid;
vector<int> neighbors[144], cells[12];
int order[12], answer[12], forbidden[14];

int solve(int depth, int rows,int cols,int limit){
    if(depth==12) return 1;
    int count=0;
    for(int i:cells[order[depth]]){
        int r=i/12, c=1<<(i%12);
        if((rows>>r&1) || ((cols|forbidden[r+1])&c)) continue;
        answer[r]=i;
        int before=forbidden[r],after=forbidden[r+2];
        forbidden[r]|=(c<<1)|(c>>1);
        forbidden[r+2]|=(c<<1)|(c>>1);
        count+=solve(depth+1,rows|(1<<r),cols|c,limit-count);
        forbidden[r]=before;
        forbidden[r+2]=after;
        if(count>=limit) break;
    }
    return count;
}

int solutions(int cap){
    for(int i=0;i<12;i++){cells[i].clear();order[i]=i;}
    for(int i=0;i<144;i++) cells[grid[i]].push_back(i);
    stable_sort(order,order+12,[](int a,int b){return cells[a].size()<cells[b].size();});
    return solve(0,0,0,cap);
}
bool connected(int id,int size) {
    int queue[144]={int(find(grid.begin(),grid.end(),id)-grid.begin())};
    bool seen[144]={};
    seen[queue[0]]=true;
    int end=1;
    for(int j=0;j<end;j++) for(int i:neighbors[queue[j]]) {
        if(grid[i]!=id || seen[i]) continue;
        seen[i]=true;
        queue[end++]=i;
    }
    return end==size;
}
int main(int argc,char**argv) {
    // Preserve the historical searches when no minimum is specified.
    const int minimum = argc > 2 ? stoi(argv[2]) : 3;
    if (minimum < 3 || minimum > 5) return 2;
    for(int i=0;i<144;i++) for(int j=0;j<144;j++)
        if(abs(i/12-j/12)+abs(i%12-j%12)==1) neighbors[i].push_back(j);
    // Optional inclusive lower bound for replaying a published seed.
    const int first = argc > 3 ? stoi(argv[3]) : 1;
    if (first < 1) return 2;
    for(int seed=first;seed<=stoi(argv[1]);seed++){
        mt19937 rng(seed);
        for(int i=0;i<144;i++) grid[i]=i/24*2+(i%12)/6;
        int best=80;
        for(int step=0;step<7000;step++){
            int i=rng()%144;
            int a=grid[i], b=grid[neighbors[i][rng()%neighbors[i].size()]];
            if(a==b) continue;
            int n=count(grid.begin(),grid.end(),a);
            if(n<=minimum || count(grid.begin(),grid.end(),b)>=27) continue;
            grid[i]=b;
            if(!connected(a,n-1)){grid[i]=a;continue;}
            if(step<1000) continue;
            int score=solutions(best+1);
            if(score==1){
                solutions(1);
                cout<<seed<<" ";
                for(int x:grid) cout<<char(65+x);
                cout<<" ";
                for(int j=0;j<12;j++) cout<<(j?",":"")<<answer[j];
                cout<<endl;
                break;
            }
            if(score==0 || (score>best && best<80)) grid[i]=a;
            else best=min(best,score);
        }
    }
}
